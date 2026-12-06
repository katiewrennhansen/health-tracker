import type { Advice, Injury } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Today } from "@/features/Today/Today";
import { adviceFixture } from "@/test/fixtures";
import { today } from "@/utils/utils";

const data = vi.hoisted(() => ({
  user: null as { firstName: string } | null,
  advice: {
    data: undefined as Advice | undefined,
    isPending: false,
    error: null as Error | null,
  },
  checkedInToday: true,
  checkInsError: null as Error | null,
  injuries: [] as Injury[],
}));
// The name comes from Clerk's user.
vi.mock("@clerk/react", () => ({ useUser: () => ({ user: data.user }) }));
vi.mock("@/queries/useAdvice", () => ({ useAdvice: () => data.advice }));
vi.mock("@/queries/useCheckIns", () => ({
  useCheckIns: () => ({
    todayCheckIn: data.checkedInToday ? { id: "c1" } : undefined,
    error: data.checkInsError,
  }),
}));
const useInjuries = vi.hoisted(() => vi.fn());
vi.mock("@/queries/useInjuries", () => ({ useInjuries }));
vi.mock("@/queries/useIllnesses", () => ({
  useIllnesses: () => ({ data: [] }),
}));
// Cards and banners that load or save their own data have their own tests; stand-ins here.
vi.mock("@/features/Today/DaySummaryCard", () => ({
  DaySummaryCard: () => <div>Day summary</div>,
}));
vi.mock("@/features/Today/MonthSummaryCard", () => ({
  MonthSummaryCard: () => <div>Month summary</div>,
}));
vi.mock("@/components/InjuryBanner", () => ({
  InjuryBanner: ({ injury }: { injury: Injury }) => (
    <div>Injury banner: {injury.bodyArea}</div>
  ),
}));
vi.mock("@/components/CheckInModal", () => ({
  CheckInModal: () => <div role="dialog">Check-in form</div>,
}));

const stamps = {
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: "2026-11-01T00:00:00Z",
};

beforeEach(() => {
  data.user = null;
  data.advice = { data: adviceFixture, isPending: false, error: null };
  data.checkedInToday = true;
  data.checkInsError = null;
  data.injuries = [];
  useInjuries.mockImplementation(() => ({ data: data.injuries }));
});

describe("Today", () => {
  it("warns when today's check-in, illnesses or injuries couldn't load, instead of hiding them", () => {
    useInjuries.mockImplementation(() => ({
      data: undefined,
      error: new Error("500"),
    }));
    render(<Today />);

    expect(
      screen.getByText("Some of today's information couldn't load"),
    ).toBeInTheDocument();
  });

  it("doesn't offer the check-in when whether it's done couldn't be loaded", () => {
    data.checkedInToday = false;
    data.checkInsError = new Error("500");
    render(<Today />);

    expect(
      screen.getByText("Some of today's information couldn't load"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /start check-in/i }),
    ).not.toBeInTheDocument();
  });

  it("greets the user by first name", () => {
    data.user = { firstName: "Sam" };
    render(<Today />);
    expect(
      screen.getByRole("heading", { name: "Hi Sam!" }),
    ).toBeInTheDocument();
  });

  it("shows the readiness, factors, day and month cards, and the chart once advice loads", () => {
    render(<Today />);

    expect(
      screen.getByRole("heading", { name: "Keep it light today" }),
    ).toBeInTheDocument();
    expect(screen.getByText("What's behind it")).toBeInTheDocument();
    expect(screen.getByText("Day summary")).toBeInTheDocument();
    expect(screen.getByText("Month summary")).toBeInTheDocument();
    expect(screen.getByText("7 Day training load")).toBeInTheDocument();
  });

  it("shows a loading skeleton while the advice loads", () => {
    data.advice = { data: undefined, isPending: true, error: null };
    render(<Today />);
    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
  });

  it("shows a message if the advice can't be loaded", () => {
    data.advice = {
      data: undefined,
      isPending: false,
      error: new Error("500"),
    };
    render(<Today />);
    expect(
      screen.getByText("Unable to load today's advice."),
    ).toBeInTheDocument();
  });

  it("offers the check-in until it's done, and opens it from the banner", async () => {
    data.checkedInToday = false;
    render(<Today />);

    await userEvent.click(
      screen.getByRole("button", { name: /start check-in/i }),
    );
    expect(screen.getByRole("dialog")).toHaveTextContent("Check-in form");
  });

  it("hides the check-in banner once it's done", () => {
    render(<Today />);
    expect(screen.queryByText("Morning check-in")).not.toBeInTheDocument();
  });

  it("asks for today's injuries and shows a banner for each one", () => {
    // The server returns only injuries still going today, so the page doesn't filter them.
    data.injuries = [
      {
        id: "i1",
        startDate: "2026-01-01",
        endDate: null,
        bodyArea: "knee",
        severity: 3,
        ...stamps,
      },
    ];
    render(<Today />);

    expect(useInjuries).toHaveBeenCalledWith({
      startDate: today(),
      endDate: today(),
    });
    expect(screen.getByText("Injury banner: knee")).toBeInTheDocument();
  });
});
