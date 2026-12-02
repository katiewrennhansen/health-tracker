import { describe, expect, it } from "vitest";
import { isCheckViolation, isUniqueViolation } from "./errors.ts";

const uniqueError = { code: "23505", constraint: "some_unique" };
const checkError = { code: "23514", constraint: "some_check" };

describe("isUniqueViolation", () => {
  it("matches a unique violation, with or without the constraint name", () => {
    expect(isUniqueViolation(uniqueError)).toBe(true);
    expect(isUniqueViolation(uniqueError, "some_unique")).toBe(true);
  });

  it("finds the Postgres error on a wrapper's cause chain", () => {
    const wrapped = new Error("query failed", {
      cause: new Error("driver", { cause: uniqueError }),
    });

    expect(isUniqueViolation(wrapped, "some_unique")).toBe(true);
  });

  it("does not match another constraint or another error code", () => {
    expect(isUniqueViolation(uniqueError, "other_unique")).toBe(false);
    expect(isUniqueViolation(checkError)).toBe(false);
  });

  it("does not match values that aren't Postgres errors", () => {
    expect(isUniqueViolation(new Error("boom"))).toBe(false);
    expect(isUniqueViolation(null)).toBe(false);
    expect(isUniqueViolation("23505")).toBe(false);
  });
});

describe("isCheckViolation", () => {
  it("matches a check violation, with or without the constraint name", () => {
    expect(isCheckViolation(checkError)).toBe(true);
    expect(isCheckViolation(checkError, "some_check")).toBe(true);
  });

  it("does not match another constraint or another error code", () => {
    expect(isCheckViolation(checkError, "other_check")).toBe(false);
    expect(isCheckViolation(uniqueError)).toBe(false);
  });
});
