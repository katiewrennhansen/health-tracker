import { assessReadiness } from "@health-tracker/shared";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { generateAdviceText, writeAdvice } from "./advice.ts";

const { create } = vi.hoisted(() => ({ create: vi.fn() }));
vi.mock("./client.ts", () => ({ openai: { responses: { create } } }));

const noInputs = {
  activities: [],
  checkIns: [],
  alcohol: [],
  illnesses: [],
  injuries: [],
  travel: [],
  averageSleepMinutes: null,
  firstActivityDate: null,
};

/** Rules-only advice for a user with nothing logged. */
const advice = assessReadiness(noInputs, "2026-12-04");

const validText = {
  headline: "Good to go",
  summary: "Nothing you've logged is holding you back.",
  suggestedSession: "45 min tempo run, effort 7 out of 10",
};

/** A Responses API reply with the given text output. */
const reply = (outputText: string, status = "completed") => ({
  status,
  output_text: outputText,
});

describe("generateAdviceText", () => {
  beforeEach(() => {
    create.mockReset();
  });

  it("returns the model's advice text when it fits the schema", async () => {
    create.mockResolvedValueOnce(reply(JSON.stringify(validText)));

    await expect(generateAdviceText(advice)).resolves.toEqual(validText);
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("sends the readiness and the factors that matter as JSON, without the chart data", async () => {
    create.mockResolvedValueOnce(reply(JSON.stringify(validText)));
    const withDrinks = assessReadiness(
      { ...noInputs, alcohol: [{ date: "2026-12-03", drinks: 5 }] },
      "2026-12-04",
    );

    await generateAdviceText(withDrinks);

    const request = create.mock.calls[0]?.[0] as { input: string };
    const signals = JSON.parse(request.input) as Record<string, unknown>;
    expect(signals).toMatchObject({
      readiness: withDrinks.readiness,
      hasCheckedInToday: false,
      factors: [{ label: "Alcohol", effect: "limits" }],
    });
    expect(signals).not.toHaveProperty("date");
    expect(signals.trainingLoad).not.toHaveProperty("days");
  });

  it.each([
    ["isn't JSON", reply("Sorry, I can't help with that.")],
    ["is missing a field", reply(JSON.stringify({ headline: "Go" }))],
    [
      "has an empty field",
      reply(JSON.stringify({ ...validText, headline: " " })),
    ],
    ["was cut off", reply("", "incomplete")],
  ])("retries once when the reply %s", async (_case, invalid) => {
    create
      .mockResolvedValueOnce(invalid)
      .mockResolvedValueOnce(reply(JSON.stringify(validText)));

    await expect(generateAdviceText(advice)).resolves.toEqual(validText);
    expect(create).toHaveBeenCalledTimes(2);
  });

  it("throws when the reply is still invalid after the retry", async () => {
    create.mockResolvedValue(reply("not json"));

    await expect(generateAdviceText(advice)).rejects.toThrow(
      "LLM advice was invalid after 2 attempts",
    );
    expect(create).toHaveBeenCalledTimes(2);
  });

  it("passes API errors on without retrying", async () => {
    create.mockRejectedValueOnce(new Error("Connection error"));

    await expect(generateAdviceText(advice)).rejects.toThrow(
      "Connection error",
    );
    expect(create).toHaveBeenCalledTimes(1);
  });
});

/** Rules-only advice for a user with an illness that started today. */
const adviceWhenIll = (
  symptoms: ("fever" | "cough" | "headache" | "sore_throat")[],
) =>
  assessReadiness(
    {
      ...noInputs,
      illnesses: [
        { startDate: "2026-12-04", endDate: null, severity: "mild", symptoms },
      ],
    },
    "2026-12-04",
  );

describe("writeAdvice", () => {
  beforeEach(() => {
    create.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("uses the model's wording and keeps the rules' readiness and factors", async () => {
    create.mockResolvedValueOnce(reply(JSON.stringify(validText)));

    await expect(writeAdvice(advice)).resolves.toEqual({
      advice: { ...advice, ...validText },
      source: "llm",
    });
  });

  it("falls back to the rules-only advice when the API call fails", async () => {
    create.mockRejectedValueOnce(new Error("Connection error"));

    await expect(writeAdvice(advice)).resolves.toEqual({
      advice,
      source: "rules",
    });
    expect(console.error).toHaveBeenCalled();
  });

  it("falls back to the rules-only advice when the reply is still invalid", async () => {
    create.mockResolvedValue(reply("not json"));

    await expect(writeAdvice(advice)).resolves.toEqual({
      advice,
      source: "rules",
    });
  });

  it.each([["fever"], ["cough"]] as const)(
    "says rest without asking the model when the user has a %s",
    async (symptom) => {
      const ill = adviceWhenIll([symptom]);

      const { advice: result, source } = await writeAdvice(ill);

      expect(create).not.toHaveBeenCalled();
      expect(source).toBe("rules");
      expect(result).toEqual(ill);
      expect(result.readiness).toBe("rest");
      expect(result.suggestedSession).toMatch(/no training/i);
    },
  );

  it("keeps the rules' light-walk session while a mild illness is active", async () => {
    const ill = adviceWhenIll(["sore_throat"]);
    create.mockResolvedValueOnce(reply(JSON.stringify(validText)));

    const { advice: result } = await writeAdvice(ill);

    expect(result.readiness).toBe("easy");
    expect(result.headline).toBe(validText.headline);
    expect(result.suggestedSession).toBe(ill.suggestedSession);
    expect(result.suggestedSession).toMatch(/light walk at most/i);
  });
});
