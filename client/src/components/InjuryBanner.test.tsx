import type { Injury } from "@health-tracker/shared";
import type * as HeroUI from "@heroui/react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { InjuryBanner } from "@/components/InjuryBanner";
import { today } from "@/utils/utils";

const { updateInjury, toast } = vi.hoisted(() => ({
  updateInjury: { mutateAsync: vi.fn(), isPending: false },
  toast: { success: vi.fn(), danger: vi.fn() },
}));
vi.mock("@/queries/useInjuriesMutations", () => ({
  useInjuriesMutations: () => ({ updateInjury }),
}));
vi.mock("@heroui/react", async (importOriginal) => ({
  ...(await importOriginal<typeof HeroUI>()),
  toast,
}));

// Started today, so it's day 1.
const knee: Injury = {
  id: "i1",
  startDate: today(),
  endDate: null,
  bodyArea: "knee",
  severity: 4,
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: "2026-11-01T00:00:00Z",
};

const markHealed = () =>
  userEvent.click(screen.getByRole("button", { name: "Mark healed" }));

beforeEach(() => {
  vi.clearAllMocks();
  updateInjury.isPending = false;
});

describe("InjuryBanner", () => {
  it("shows where, how bad, and which day of the injury it is", () => {
    render(<InjuryBanner injury={knee} />);

    expect(
      screen.getByText("Knee injury · severity 4/10 · day 1"),
    ).toBeInTheDocument();
  });

  it("marks the injury healed today", async () => {
    render(<InjuryBanner injury={knee} />);
    await markHealed();

    expect(updateInjury.mutateAsync).toHaveBeenCalledWith({
      id: "i1",
      patch: { endDate: today() },
    });
    expect(toast.success).toHaveBeenCalledWith("Knee injury marked healed");
  });

  it("tells the user when marking it healed fails", async () => {
    updateInjury.mutateAsync.mockRejectedValueOnce(new Error("500"));
    render(<InjuryBanner injury={knee} />);
    await markHealed();

    expect(toast.danger).toHaveBeenCalledWith(
      "Couldn't mark the injury healed",
    );
  });

  it("disables the button while saving", () => {
    updateInjury.isPending = true;
    render(<InjuryBanner injury={knee} />);

    expect(screen.getByRole("button", { name: /Mark healed/ })).toBeDisabled();
  });
});
