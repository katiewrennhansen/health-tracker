import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { format, subDays } from "date-fns";
import { describe, expect, it, vi } from "vitest";
import { type DateShortcut, WhenField } from "@/components/WhenField";

const shortcuts: DateShortcut[] = [
  { label: "Today", daysAgo: 0 },
  { label: "Yesterday", daysAgo: 1 },
];
const daysAgo = (days: number) =>
  format(subDays(new Date(), days), "yyyy-MM-dd");

const renderWhen = (value: string, errorMessage?: string) => {
  const onChange = vi.fn();
  render(
    <WhenField
      label="When"
      shortcuts={shortcuts}
      name="date"
      value={value}
      onChange={onChange}
      onBlur={vi.fn()}
      errorMessage={errorMessage}
    />,
  );
  return { onChange };
};

const option = (name: string) => screen.getByRole("radio", { name });
/** The date picker's segmented input, shown only while picking a date. */
const datePicker = () => screen.queryByRole("group", { name: "Date" });

describe("WhenField", () => {
  it("offers the shortcuts plus Pick a date", () => {
    renderWhen(daysAgo(0));
    expect(screen.getAllByRole("radio").map((o) => o.textContent)).toEqual([
      "Today",
      "Yesterday",
      "Pick a date",
    ]);
  });

  it("selects the shortcut that matches the value, with no date picker", () => {
    renderWhen(daysAgo(1));

    expect(option("Yesterday")).toHaveAttribute("aria-checked", "true");
    expect(datePicker()).not.toBeInTheDocument();
  });

  it("sets the date from a shortcut", async () => {
    const { onChange } = renderWhen(daysAgo(0));

    await userEvent.click(option("Yesterday"));
    expect(onChange).toHaveBeenCalledWith(daysAgo(1));
  });

  it("starts on Pick a date when the value isn't a shortcut", () => {
    renderWhen("2026-01-15");

    expect(option("Pick a date")).toHaveAttribute("aria-checked", "true");
    expect(datePicker()).toBeInTheDocument();
  });

  it("shows the date picker after choosing Pick a date, without changing the date", async () => {
    const { onChange } = renderWhen(daysAgo(0));

    await userEvent.click(option("Pick a date"));

    expect(datePicker()).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("shows the error once: under the shortcuts, or under the picker when picking", () => {
    renderWhen(daysAgo(0), "Enter a date");
    expect(screen.getAllByText("Enter a date")).toHaveLength(1);
  });
});
