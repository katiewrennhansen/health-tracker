import type { CheckIn as CheckInEntry } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CheckIn } from "@/features/CheckIns/CheckIn";
import { formatDate, today } from "@/utils/utils";

const data = vi.hoisted(() => ({
  checkIns: {
    data: [] as CheckInEntry[],
    isPending: false,
    error: null as Error | null,
  },
}));
// The page loads check-ins a page at a time; a stand-in hook returns what each test sets.
const usePaginatedCheckIns = vi.hoisted(() => vi.fn());
vi.mock("@/queries/usePaginatedCheckIns", () => ({ usePaginatedCheckIns }));
// The average sleep comes from the server's summary.
const summary = vi.hoisted(() => ({ averageSleep: null as number | null }));
vi.mock("@/queries/useSummary", () => ({
  useSummary: () => ({ data: summary }),
}));
const loadMore = vi.hoisted(() => ({
  watchEnd: vi.fn(),
  hasNextPage: false,
  isFetchingNextPage: false,
}));
// The form and modal save through their own hooks and have their own tests; stand-ins here.
vi.mock("@/features/CheckIns/CheckInForm", () => ({
  CheckInForm: () => <form aria-label="Check-in form" />,
}));
vi.mock("@/components/CheckInModal", () => ({
  CheckInModal: ({
    checkIn,
    onClose,
  }: {
    checkIn: CheckInEntry;
    onClose: () => void;
  }) => (
    <div role="dialog" aria-label={`Editing ${checkIn.date}`}>
      <button type="button" onClick={onClose}>
        Close
      </button>
    </div>
  ),
}));

const yesterday: CheckInEntry = {
  id: "3f1c2b4a-5d6e-4f70-8a9b-0c1d2e3f4a5b",
  date: "2026-11-20",
  sleepMinutes: 420,
  soreness: 2,
  mood: 4,
  energy: 4,
  stress: 1,
  createdAt: "2026-11-20T07:00:00Z",
  updatedAt: "2026-11-20T07:00:00Z",
};

beforeEach(() => {
  summary.averageSleep = null;
  data.checkIns = { data: [yesterday], isPending: false, error: null };
  loadMore.hasNextPage = false;
  usePaginatedCheckIns.mockImplementation(() => ({
    items: data.checkIns.data,
    isPending: data.checkIns.isPending,
    error: data.checkIns.error,
    loadMore,
  }));
});

describe("CheckIn", () => {
  it("shows the title and today's form when there's no check-in yet", () => {
    render(<CheckIn />);

    expect(
      screen.getByRole("heading", { name: "Morning check-in" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("form", { name: "Check-in form" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Check-in completed for today!"),
    ).not.toBeInTheDocument();
  });

  it("swaps the form for a banner once today's check-in is done", () => {
    data.checkIns.data = [
      { ...yesterday, id: crypto.randomUUID(), date: today() },
    ];
    render(<CheckIn />);

    expect(
      screen.getByText("Check-in completed for today!"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("form", { name: "Check-in form" }),
    ).not.toBeInTheDocument();
  });

  it("shows only a loading skeleton while check-ins load", () => {
    data.checkIns = { data: [], isPending: true, error: null };
    render(<CheckIn />);
    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();

    expect(
      screen.queryByRole("form", { name: "Check-in form" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Past week")).not.toBeInTheDocument();
  });

  it("says when check-ins fail to load, inside the past-week table", () => {
    data.checkIns = { data: [], isPending: false, error: new Error("Boom") };
    render(<CheckIn />);

    expect(screen.getByText("Past week")).toBeInTheDocument();
    expect(
      screen.getByText("Unable to load your check-ins."),
    ).toBeInTheDocument();
  });

  it("opens the edit modal for a past check-in and closes it", async () => {
    render(<CheckIn />);

    await userEvent.click(
      screen.getByRole("button", {
        name: `Edit check-in for ${formatDate(yesterday.date)}`,
      }),
    );
    expect(
      screen.getByRole("dialog", { name: `Editing ${yesterday.date}` }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("asks for every check-in, a page at a time, with no date range", () => {
    render(<CheckIn />);

    expect(usePaginatedCheckIns).toHaveBeenCalledWith();
  });

  it("gives the table the hook's loadMore, so scrolling to the end loads more", () => {
    loadMore.hasNextPage = true;
    render(<CheckIn />);

    // The Table puts the hook's callback ref on its end-of-rows marker (tested with the Table).
    expect(loadMore.watchEnd).toHaveBeenCalledWith(expect.any(HTMLDivElement));
  });

  it("shows the user's average sleep under the past week", () => {
    summary.averageSleep = 498;
    render(<CheckIn />);

    expect(screen.getByText("Sleep: 8.3 h (average)")).toBeInTheDocument();
  });
});
