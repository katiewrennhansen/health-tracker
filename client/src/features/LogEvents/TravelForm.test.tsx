import type { Travel } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TravelForm } from "@/features/LogEvents/TravelForm";
import type * as Ui from "@/ui";
import { today } from "@/utils/utils";

const { createTravel, updateTravel, toast } = vi.hoisted(() => ({
  createTravel: { mutateAsync: vi.fn(), isPending: false },
  updateTravel: { mutateAsync: vi.fn(), isPending: false },
  toast: { success: vi.fn(), danger: vi.fn() },
}));
vi.mock("@/queries/useTravelMutations", () => ({
  useTravelMutations: () => ({ createTravel, updateTravel }),
}));
vi.mock("@/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof Ui>()),
  toast,
}));

const savedTrip: Travel = {
  id: "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
  startDate: "2026-11-05",
  endDate: "2026-11-10",
  destination: "Denver",
  altitudeM: 1600,
  timeZoneShift: -2,
  notes: null,
  createdAt: "2026-11-05T09:00:00Z",
  updatedAt: "2026-11-05T09:00:00Z",
};

const destination = () => screen.getByRole("textbox", { name: "Where to?" });
const save = (name = "Save trip") =>
  userEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("TravelForm", () => {
  it("logs a trip leaving today, leaving the optional fields empty", async () => {
    render(<TravelForm />);

    await userEvent.type(destination(), "Denver");
    await save();

    expect(createTravel.mutateAsync).toHaveBeenCalledWith({
      startDate: today(),
      endDate: null,
      destination: "Denver",
      altitudeM: null,
      timeZoneShift: null,
      notes: null,
    });
    expect(toast.success).toHaveBeenCalledWith("Trip saved.");
  });

  it("saves the notes typed in", async () => {
    render(<TravelForm />);

    await userEvent.type(destination(), "Lisbon");
    const notes = screen.getByRole("textbox", { name: /notes/i });
    await userEvent.type(notes, "Long flight");
    await save();
    expect(createTravel.mutateAsync).toHaveBeenLastCalledWith(
      expect.objectContaining({ notes: "Long flight" }),
    );
  });

  it("asks where to before saving", async () => {
    render(<TravelForm />);
    await save();

    expect(await screen.findByText("Enter a destination")).toBeInTheDocument();
    expect(createTravel.mutateAsync).not.toHaveBeenCalled();
  });

  it("edits a trip, sending only what changed", async () => {
    const onSaved = vi.fn();
    render(<TravelForm trip={savedTrip} onSaved={onSaved} />);

    expect(destination()).toHaveValue("Denver");
    await userEvent.clear(destination());
    await userEvent.type(destination(), "Boulder");
    await save("Save changes");

    expect(updateTravel.mutateAsync).toHaveBeenCalledWith({
      id: savedTrip.id,
      patch: { destination: "Boulder" },
    });
    expect(toast.success).toHaveBeenCalledWith("Trip updated.");
    expect(onSaved).toHaveBeenCalledOnce();
  });
});
