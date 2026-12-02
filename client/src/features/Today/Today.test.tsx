import type { Advice, Injury, User } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Today } from "@/features/Today/Today";
import { adviceFixture } from "@/test/fixtures";

const data = vi.hoisted(() => ({
  user: null as User | null,
  advice: {
    data: undefined as Advice | undefined,
    isPending: false,
    error: null as Error | null,
  },
  checkedInToday: true,
  injuries: [] as Injury[],
}));
vi.mock("@/queries/useUser", () => ({ useUser: () => ({ data: data.user }) }));
vi.mock("@/queries/useAdvice", () => ({ useAdvice: () => data.advice }));
vi.mock("@/queries/useTodayCheckIn", () => ({
  useTodayCheckIn: () => ({ checkedInToday: data.checkedInToday }),
}));
vi.mock("@/queries/useInjuries", () => ({
  useInjuries: () => ({ data: data.injuries }),
}));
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
  data.injuries = [];
});

describe("Today", () => {
  it("greets the user by name", () => {
    data.user = {
      id: "user_1",
      name: "Sam",
      age: null,
      heightCm: null,
      weightKg: null,
      ...stamps,
    };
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
    expect(screen.getByText("Training load, last 7 days")).toBeInTheDocument();
  });

  it("shows a spinner while the advice loads", () => {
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

  it("shows a banner for each injury still going, but not ones that are over", () => {
    data.injuries = [
      {
        id: "i1",
        startDate: "2026-01-01",
        endDate: null,
        bodyArea: "knee",
        severity: 3,
        ...stamps,
      },
      {
        id: "i2",
        startDate: "2026-01-01",
        endDate: "2026-01-10",
        bodyArea: "ankle",
        severity: 2,
        ...stamps,
      },
    ];
    render(<Today />);

    expect(screen.getByText("Injury banner: knee")).toBeInTheDocument();
    expect(screen.queryByText("Injury banner: ankle")).not.toBeInTheDocument();
  });
});
