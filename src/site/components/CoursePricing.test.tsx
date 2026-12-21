import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CoursePriceSummary } from "./CoursePricing";
import {
  coursePriceLabel,
  formatCourseDuration,
  formatRupees,
  perSessionLabel,
} from "@/site/data/coursePricing";
import { catalogueCourses } from "@/site/data/courseCatalogue";

const byId = (id: string) => catalogueCourses.find((course) => course.id === id)!;

describe("pricing helpers", () => {
  it("formats rupees with Indian digit grouping", () => {
    expect(formatRupees(950)).toBe("₹950");
    expect(formatRupees(1140)).toBe("₹1,140");
    expect(formatRupees(19000)).toBe("₹19,000");
    expect(formatRupees(150000)).toBe("₹1,50,000");
    expect(perSessionLabel({ ratePerSession: 950 })).toBe("₹950 / session");
    expect(perSessionLabel({ ratePerSession: null })).toBeUndefined();
    expect(coursePriceLabel({ priceDisplay: null, priceAmount: 4750 })).toBe("₹4,750");
  });
});

describe("formatCourseDuration", () => {
  it("prefixes durations with Up to, once", () => {
    expect(formatCourseDuration("6 Months")).toBe("Up to 6 Months");
    expect(formatCourseDuration("3 Months")).toBe("Up to 3 Months");
    expect(formatCourseDuration("1 Week")).toBe("Up to 1 Week");
    expect(formatCourseDuration(" 12 Months ")).toBe("Up to 12 Months");
    expect(formatCourseDuration("Up to 9 Months")).toBe("Up to 9 Months");
    expect(formatCourseDuration("up to 4 Months")).toBe("up to 4 Months");
  });

  it("gives nothing for unknown durations", () => {
    expect(formatCourseDuration(null)).toBeUndefined();
    expect(formatCourseDuration("")).toBeUndefined();
    expect(formatCourseDuration("Not specified")).toBeUndefined();
  });

  it("leaves the workbook data unchanged", () => {
    expect(byId("CRS-001").duration).toBe("6 Months");
  });
});

describe("CoursePriceSummary", () => {
  it("shows the total price with sessions and rate", () => {
    render(<CoursePriceSummary course={byId("CRS-001")} />);
    const block = screen.getByTestId("registration-price");
    expect(block).toHaveTextContent("₹19,000");
    expect(block).toHaveTextContent("20 sessions · ₹950 / session");
    expect(block).toHaveTextContent("Extra sessions to finish: ₹0");
  });

  it("shows nothing when the course has no price", () => {
    const { container } = render(
      <CoursePriceSummary course={{ ...byId("CRS-001"), priceDisplay: null, priceAmount: null }} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
