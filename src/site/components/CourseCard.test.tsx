import { render, screen } from "@testing-library/react";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import CourseCard from "./CourseCard";
import type { CourseRecord } from "@/site/data/courseCatalogue";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    params,
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & {
    to: string;
    params?: { slug: string };
    children?: ReactNode;
  }) => (
    <a href={to === "/courses/$slug/" ? `/courses/${params?.slug ?? ""}/` : to} {...props}>
      {children}
    </a>
  ),
}));

function fixture(overrides: Partial<CourseRecord> = {}): CourseRecord {
  return {
    id: "test-course",
    title: "Approved test course",
    slug: "approved-test-course",
    routeSlug: "approved-test-course",
    catalogueInclusion: "intended",
    offeringApproved: true,
    subject: "Python",
    programType: "Course",
    learningModel: "Live",
    level: "Easy",
    language: "English",
    lessons: 20,
    plannedSessions: 20,
    gradeFrom: 4,
    gradeTo: 6,
    ageGroup: "10-13 years",
    duration: "6 Months",
    shortDescription: "A test description.",
    overview: "Test-only overview.",
    learningOutcomes: ["Build", "Create", "Debug", "Share"],
    thumbnailReady: true,
    thumbnailUrl: "/images/courses/approved-test-course.webp",
    enrolCta: "Book a Free Class",
    ...overrides,
  };
}

describe("CourseCard", () => {
  it("shows approved metadata and links the full card to its course detail", () => {
    render(<CourseCard course={fixture({ programType: "Camp" })} />);

    expect(screen.getByRole("link", { name: "View course: Approved test course" })).toHaveAttribute(
      "href",
      "/courses/approved-test-course/",
    );
    expect(screen.getByRole("img", { name: "Approved test course" })).toBeInTheDocument();
    expect(screen.getByText("Grade 4–6")).toBeInTheDocument();
    // The age group is no longer shown on cards.
    expect(screen.queryByText("10-13 years")).not.toBeInTheDocument();
    expect(screen.getByText("20 lessons")).toBeInTheDocument();
    expect(screen.getByText("English")).toBeInTheDocument();
    // Subject, program type and duration are no longer shown on cards.
    expect(screen.queryByText("Python")).toBeNull();
    expect(screen.queryByText("Camp")).toBeNull();
    expect(screen.queryByText("6 Months")).toBeNull();
    expect(screen.getByText("View Course")).toBeInTheDocument();
  });

  it("uses a neutral fallback when the optional thumbnail file is absent", () => {
    render(<CourseCard course={fixture({ thumbnailUrl: null })} />);

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "View course: Approved test course" }),
    ).toBeInTheDocument();
  });

  it("keeps sparse workbook records useful without showing unresolved placeholder values", () => {
    render(
      <CourseCard
        course={fixture({
          gradeFrom: null,
          gradeTo: null,
          level: "Not specified",
          language: "Not specified",
          learningModel: "ALTS (meaning to confirm)",
          duration: null,
          lessons: null,
          shortDescription: null,
          thumbnailUrl: null,
        })}
      />,
    );

    expect(screen.getByText("Approved test course")).toBeInTheDocument();
    expect(screen.queryByText("Not specified")).not.toBeInTheDocument();
    expect(screen.queryByText("ALTS (meaning to confirm)")).not.toBeInTheDocument();
    expect(screen.queryByText(/lessons$/)).not.toBeInTheDocument();
    expect(screen.getByText("View Course")).toBeInTheDocument();
  });
});

describe("CourseCard labels", () => {
  it.each(["Course", "Camp", "Capstone"])("no longer shows a %s label", (programType) => {
    render(<CourseCard course={fixture({ programType })} />);
    expect(screen.queryByText(programType)).toBeNull();
  });

  it("no longer shows the subject label above the title", () => {
    render(<CourseCard course={fixture({ subject: "Coding" })} />);
    expect(screen.queryByText("Coding")).toBeNull();
  });
});

describe("CourseCard details and actions", () => {
  const details = (container: HTMLElement) =>
    [...container.querySelectorAll("dl > div")].map((item) => ({
      label: item.querySelector("dt")?.textContent,
      value: item.querySelector("dd")?.textContent,
    }));

  it("shows only language and lessons, on one line", () => {
    const { container } = render(
      <CourseCard course={fixture({ language: "English", lessons: 20, level: "Moderate" })} />,
    );
    expect(details(container)).toEqual([
      { label: "Language", value: "English" },
      { label: "Lessons", value: "20 lessons" },
    ]);
    expect(container.querySelectorAll("dl")).toHaveLength(1);
    expect(container.querySelector("dl")!.className).toContain("flex-nowrap");
    expect(screen.queryByText("6 Months")).toBeNull();
    expect(screen.queryByText("Moderate")).toBeNull();
  });

  it.each(["Course", "Camp", "Capstone"])("shows lessons on every %s card", (programType) => {
    const { container } = render(
      <CourseCard course={fixture({ programType, lessons: 5, duration: "1 Week" })} />,
    );
    expect(details(container).map((d) => d.value)).toContain("5 lessons");
    expect(screen.queryByText("1 Week")).toBeNull();
  });

  it("leaves out unknown language or lessons", () => {
    const { container } = render(
      <CourseCard course={fixture({ language: "Not specified", lessons: 12 })} />,
    );
    expect(details(container)).toEqual([{ label: "Lessons", value: "12 lessons" }]);
  });

  it("shows the price, or a free trial cue when there is none", () => {
    const { unmount } = render(
      <CourseCard course={fixture({ priceDisplay: "₹19,000", priceAmount: 19000 })} />,
    );
    expect(screen.getByText("₹19,000")).toBeInTheDocument();
    expect(screen.queryByText("Free trial class available")).toBeNull();
    unmount();
    render(<CourseCard course={fixture({ priceDisplay: null })} />);
    expect(screen.getByText("Free trial class available")).toBeInTheDocument();
  });

  it("puts Book Free Trial and View Course side by side, outside the course link", () => {
    render(<CourseCard course={fixture()} />);
    const trial = screen.getByRole("button", {
      name: "Book a free trial class for Approved test course",
    });
    const view = screen.getByText("View Course");
    expect(trial.closest("a")).toBeNull();
    expect(trial.parentElement).toBe(view.parentElement);
    expect(trial.parentElement!.className).toContain("grid-cols-2");
    expect(trial.className).toContain("whitespace-nowrap");
  });
});
