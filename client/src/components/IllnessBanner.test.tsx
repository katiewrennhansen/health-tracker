import type { Illness } from "@health-tracker/shared";
import type * as HeroUI from "@heroui/react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { format, subDays } from "date-fns";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { IllnessBanner } from "@/components/IllnessBanner";
import { today } from "@/utils/utils";

const { updateIllness, toast } = vi.hoisted(() => ({
  updateIllness: { mutateAsync: vi.fn(), isPending: false },
  toast: { success: vi.fn(), danger: vi.fn() },
}));
vi.mock("@/queries/useIllnessesMutations", () => ({
  useIllnessesMutations: () => ({ updateIllness }),
}));
vi.mock("@heroui/react", async (importOriginal) => ({
  ...(await importOriginal<typeof HeroUI>()),
  toast,
}));

// Started two days ago, so today is day 3.
const flu: Illness = {
  id: "s1",
  startDate: format(subDays(new Date(), 2), "yyyy-MM-dd"),
  endDate: null,
  severity: "moderate",
  symptoms: ["fever"],
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: "2026-11-01T00:00:00Z",
};

const markHealed = () =>
  userEvent.click(screen.getByRole("button", { name: "Mark healed" }));

beforeEach(() => {
  vi.clearAllMocks();
  updateIllness.isPending = false;
});

describe("IllnessBanner", () => {
  it("shows the severity and which day of the illness it is", () => {
    render(<IllnessBanner illness={flu} />);

    expect(screen.getByText("Illness · Moderate · day 3")).toBeInTheDocument();
    expect(
      screen.getByText("Today's advice is lighter until you're better."),
    ).toBeInTheDocument();
  });

  it("marks the illness over today", async () => {
    render(<IllnessBanner illness={flu} />);
    await markHealed();

    expect(updateIllness.mutateAsync).toHaveBeenCalledWith({
      id: "s1",
      patch: { endDate: today() },
    });
    expect(toast.success).toHaveBeenCalledWith("Illness marked over");
  });

  it("tells the user when marking it over fails", async () => {
    updateIllness.mutateAsync.mockRejectedValueOnce(new Error("500"));
    render(<IllnessBanner illness={flu} />);
    await markHealed();

    expect(toast.danger).toHaveBeenCalledWith("Couldn't mark the illness over");
  });

  it("disables the button while saving", () => {
    updateIllness.isPending = true;
    render(<IllnessBanner illness={flu} />);

    expect(screen.getByRole("button", { name: /Mark healed/ })).toBeDisabled();
  });
});
