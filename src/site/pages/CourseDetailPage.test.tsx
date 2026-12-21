import { render, screen, within } from "@testing-library/react";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import CourseDetailPage from "./CourseDetailPage";
import { catalogueCourses } from "@/site/data/courseCatalogue";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; children?: ReactNode }) => {
    const { params: _params, search: _search, ...rest } = props as Record<string, unknown>;
    return (
      <a href={to} {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}>
        {children}
      </a>
    );
  },
}));
vi.mock("@/site/useSiteNavigate", () => ({ useSiteNavigate: () => vi.fn() }));
vi.mock("@/site/api/sheetForms", () => ({ sendToSheet: vi.fn() }));

const byId = (id: string) => catalogueCourses.find((course) => course.id === id)!;

describe("CourseDetailPage", () => {
  it("shows durations as Up to … in the hero and Course at a glance", () => {
    render(<CourseDetailPage course={byId("CRS-011")} />);
    expect(screen.getAllByText("Up to 6 Months")).toHaveLength(2);
    const glance = screen.getByRole("heading", { name: "Course at a glance" }).parentElement!;
    expect(within(glance).getByText("Duration").nextElementSibling).toHaveTextContent(
      "Up to 6 Months",
    );
    expect(screen.queryByText("6 Months")).toBeNull();
  });

  it("has no Pricing & Sessions section; the price stays in the registration card", () => {
    render(<CourseDetailPage course={byId("CRS-011")} />);
    expect(screen.queryByRole("heading", { name: "Pricing & Sessions" })).toBeNull();
    expect(screen.queryByText("Per-session rate")).toBeNull();
    const registration = document.getElementById("register")!;
    expect(within(registration).getByTestId("registration-price")).toHaveTextContent("₹38,000");
  });

  it("renders a one-week camp as Up to 1 Week", () => {
    const camp = catalogueCourses.find((course) => course.duration === "1 Week")!;
    render(<CourseDetailPage course={camp} />);
    expect(screen.getAllByText("Up to 1 Week").length).toBeGreaterThan(0);
  });
});
