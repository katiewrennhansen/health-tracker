import type { User } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DetailsSummary } from "@/features/User/DetailsSummary";

const savedUser: User = {
  id: "user_123",
  age: 34,
  heightCm: 172.5,
  weightKg: 68.2,
  city: "Denver",
  state: "Colorado",
  country: "USA",
  createdAt: "2026-11-01T10:00:00Z",
  updatedAt: "2026-11-01T10:00:00Z",
};
const name = { firstName: "Sam", lastName: "Lee" };

/** The value shown under a label: the text of the label's sibling. */
const valueFor = (label: string) => {
  const item = screen.getByText(label).closest("div");
  if (!item) throw new Error(`No item for ${label}`);
  return item.lastElementChild?.textContent;
};

describe("DetailsSummary", () => {
  it("shows each saved detail under its label, with units for height and weight", () => {
    render(<DetailsSummary user={savedUser} name={name} />);

    expect(valueFor("First name")).toBe("Sam");
    expect(valueFor("Last name")).toBe("Lee");
    expect(valueFor("Age")).toBe("34");
    expect(valueFor("Height")).toBe("172.5 cm");
    expect(valueFor("Weight")).toBe("68.2 kg");
    expect(valueFor("City")).toBe("Denver");
    expect(valueFor("State")).toBe("Colorado");
    expect(valueFor("Country")).toBe("USA");
  });

  it("says Not set for everything when there's no name or saved profile yet", () => {
    render(
      <DetailsSummary user={null} name={{ firstName: "", lastName: "" }} />,
    );

    for (const label of [
      "First name",
      "Last name",
      "Age",
      "Height",
      "Weight",
      "City",
      "State",
      "Country",
    ]) {
      expect(valueFor(label)).toBe("Not set");
    }
  });

  it("says Not set only for the details left blank", () => {
    render(
      <DetailsSummary
        user={{ ...savedUser, weightKg: null, state: null }}
        name={name}
      />,
    );

    expect(valueFor("Weight")).toBe("Not set");
    expect(valueFor("State")).toBe("Not set");
    expect(valueFor("Height")).toBe("172.5 cm");
    expect(screen.getAllByText("Not set")).toHaveLength(2);
  });

  it("shows Not set muted and saved values bold", () => {
    render(<DetailsSummary user={{ ...savedUser, age: null }} name={name} />);

    expect(screen.getByText("Not set")).toHaveClass("text-muted");
    expect(screen.getByText("Sam")).toHaveClass("font-medium");
  });
});
