import { render, screen } from "@testing-library/react";
import { format } from "date-fns";
import { describe, expect, it } from "vitest";
import { PageHeader } from "./PageHeader";

const todayLabel = () => format(new Date(), "EEEE, MMMM d");

describe("PageHeader", () => {
  it("shows the title as the page heading", () => {
    render(<PageHeader title="History" />);
    expect(
      screen.getByRole("heading", { level: 1, name: "History" }),
    ).toBeInTheDocument();
  });

  it("shows only the title by default", () => {
    render(<PageHeader title="History" />);
    expect(screen.queryByText(todayLabel())).not.toBeInTheDocument();
    expect(screen.getByRole("banner")).toHaveTextContent(/^History$/);
  });

  it("shows today's date when displayDate is set", () => {
    render(<PageHeader title="Log Events" displayDate />);
    expect(screen.getByText(todayLabel())).toBeInTheDocument();
  });

  it("shows the description when given", () => {
    render(
      <PageHeader title="Account" description="Your details are optional." />,
    );
    expect(screen.getByText("Your details are optional.")).toBeInTheDocument();
  });
});
