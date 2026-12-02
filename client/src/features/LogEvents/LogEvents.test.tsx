import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LogEvents } from "@/features/LogEvents/LogEvents";

// The forms save through these hooks; this page test only switches between them.
const mutation = () => ({ mutateAsync: vi.fn(), isPending: false });
vi.mock("@/queries/useActivitiesMutations", () => ({
  useActivitiesMutation: () => ({
    createActivity: mutation(),
    updateActivity: mutation(),
  }),
}));
vi.mock("@/queries/useAlcoholMutations", () => ({
  useAlcoholMutations: () => ({
    createAlcohol: mutation(),
    updateAlcohol: mutation(),
  }),
}));
vi.mock("@/queries/useIllnessesMutations", () => ({
  useIllnessesMutations: () => ({
    createIllness: mutation(),
    updateIllness: mutation(),
  }),
}));
vi.mock("@/queries/useInjuriesMutations", () => ({
  useInjuriesMutations: () => ({
    createInjury: mutation(),
    updateInjury: mutation(),
  }),
}));
vi.mock("@/queries/useTravelMutations", () => ({
  useTravelMutations: () => ({
    createTravel: mutation(),
    updateTravel: mutation(),
  }),
}));

describe("LogEvents", () => {
  it("opens on the workout form", () => {
    render(<LogEvents />);

    expect(screen.getByRole("heading", { name: "Log Events" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Log workout" })).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Save workout" }),
    ).toBeInTheDocument();
  });

  it.each([
    ["Alcohol", "Log alcohol", "Save drinks"],
    ["Illness", "Log illness", "Save illness"],
    ["Injury", "Log injury", "Save injury"],
    ["Travel", "Log travel", "Save trip"],
  ])(
    "switches to the %s form from the menu",
    async (menuItem, heading, saveButton) => {
      render(<LogEvents />);

      await userEvent.click(
        screen.getByRole("radio", { name: new RegExp(`^${menuItem}`) }),
      );

      expect(screen.getByRole("heading", { name: heading })).toBeVisible();
      expect(
        screen.getByRole("button", { name: saveButton }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Save workout" }),
      ).not.toBeInTheDocument();
    },
  );
});
