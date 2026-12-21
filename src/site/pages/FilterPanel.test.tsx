import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Toaster } from "@/components/ui/sonner";
import { emptyCatalogueFilters, type CourseRecord } from "@/site/data/courseCatalogue";
import { countActiveSheetFilters, emptyOptionMessage } from "@/site/data/catalogueFilterHints";
import { FilterPanel } from "./CoursesPage";

const sampleCourses: CourseRecord[] = [
  {
    id: "one",
    title: "Live Python",
    slug: "live-python",
    routeSlug: "live-python",
    catalogueInclusion: "intended",
    offeringApproved: true,
    subject: "Python",
    programType: "Course",
    learningModel: "Live",
    level: "Easy",
    language: "English",
    lessons: 8,
    gradeFrom: 4,
    gradeTo: 6,
    duration: "12 weeks",
    shortDescription: "A test course.",
    overview: "Test overview.",
    learningOutcomes: ["Build", "Create", "Debug", "Share"],
    thumbnailReady: true,
    thumbnailUrl: null,
    enrolCta: "Book a Free Class",
  },
  {
    id: "two",
    title: "Assisted Python",
    slug: "assisted-python",
    routeSlug: "assisted-python",
    catalogueInclusion: "intended",
    offeringApproved: true,
    subject: "Python",
    programType: "Camp",
    learningModel: "Assisted Learning (AL)",
    level: "All Levels",
    language: "Hindi",
    lessons: 5,
    gradeFrom: 6,
    gradeTo: 8,
    duration: "5 weeks",
    shortDescription: "Another test course.",
    overview: "Test overview.",
    learningOutcomes: ["Build", "Create", "Debug", "Share"],
    thumbnailReady: true,
    thumbnailUrl: null,
    enrolCta: "Book a Free Class",
  },
];

function groupTitles() {
  return [...document.querySelectorAll("summary")].map((summary) =>
    (summary.textContent ?? "").replace("−", "").trim(),
  );
}

describe("catalogue filter controls", () => {
  it("reports counts and sends checkbox state changes to its caller", () => {
    const onChange = vi.fn();
    render(
      <FilterPanel
        filters={emptyCatalogueFilters}
        courses={sampleCourses}
        onChange={onChange}
        onClear={vi.fn()}
      />,
    );

    expect(screen.getByRole("checkbox", { name: /Live/ })).toBeEnabled();
    expect(screen.getByText("Live").nextElementSibling).toHaveTextContent("1");
    // Options come from the courses themselves: nothing here is Self Learning.
    expect(screen.queryByRole("checkbox", { name: /Self Learning/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: /Live/ }));
    expect(onChange).toHaveBeenCalledWith({ ...emptyCatalogueFilters, models: ["Live"] });
  });

  it("always lists the full master options, even those the chosen subjects do not use", () => {
    const sparse = sampleCourses.map((course) => ({
      ...course,
      language: "Not specified",
      gradeFrom: null,
      gradeTo: null,
    }));
    const webCourse = {
      ...sampleCourses[0]!,
      id: "web",
      subject: "Web Development",
      language: "Tamil",
    };
    render(
      <FilterPanel
        filters={{ ...emptyCatalogueFilters, subjects: ["Python"] }}
        courses={[...sparse, webCourse]}
        onChange={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    // Subjects are chosen in the subject bar, and there is no Level filter. Grade and Language
    // come from the Web Development course alone, but stay listed while Python is chosen.
    expect(groupTitles()).toEqual(["Learning Model", "Grade", "Language", "Program Type"]);
    const tamil = screen.getByRole("checkbox", { name: /Tamil/ });
    expect(tamil).toBeEnabled();
    expect(screen.getByText("Tamil").nextElementSibling).toHaveTextContent("0");
    expect(tamil.closest("label")).toHaveAttribute("data-empty", "true");
    expect(tamil.closest("label")).toHaveClass("text-gray-400");
  });

  it("keeps 0-count options tappable and explains them with a toast instead of filtering", async () => {
    const onChange = vi.fn();
    render(
      <>
        <Toaster />
        <FilterPanel
          filters={{ ...emptyCatalogueFilters, models: ["Live"] }}
          courses={sampleCourses}
          onChange={onChange}
          onClear={vi.fn()}
        />
      </>,
    );
    // Only the Live course (Grades 4-6) is left, so Grade 8 has no matches.
    const grade8 = screen.getByRole("checkbox", { name: /^8/ });
    expect(grade8).toBeEnabled();
    fireEvent.click(grade8);
    expect(onChange).not.toHaveBeenCalled();
    expect(
      await screen.findByText("No courses available in Grade 8 for the selected filters."),
    ).toBeInTheDocument();
  });

  it("keeps a selected value that this page does not use visible so it can be removed", () => {
    const onChange = vi.fn();
    render(
      <FilterPanel
        filters={{ ...emptyCatalogueFilters, models: ["Self Learning (SL)"] }}
        courses={sampleCourses}
        onChange={onChange}
        onClear={vi.fn()}
      />,
    );

    expect(groupTitles()).toContain("Grade");
    const selectedSelfLearning = screen.getByRole("checkbox", { name: /Self Learning/ });
    expect(selectedSelfLearning).toBeEnabled();
    fireEvent.click(selectedSelfLearning);
    expect(onChange).toHaveBeenCalledWith({
      ...emptyCatalogueFilters,
      models: [],
    });
  });

  it("wires Clear all to the page state reset", () => {
    const onClear = vi.fn();
    render(
      <FilterPanel
        filters={emptyCatalogueFilters}
        courses={sampleCourses}
        onChange={vi.fn()}
        onClear={onClear}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(onClear).toHaveBeenCalledOnce();
  });
});

describe("phone filter sheet grade chips", () => {
  it("shows grades as tappable chips that still behave as checkboxes", () => {
    const onChange = vi.fn();
    const { container } = render(
      <FilterPanel
        filters={emptyCatalogueFilters}
        courses={sampleCourses}
        onChange={onChange}
        onClear={vi.fn()}
        gradeChips
      />,
    );
    const chips = container.querySelectorAll('input[id^="grades-"][id$="-chip"]');
    expect(chips.length).toBeGreaterThan(0);
    // Only grades become chips; the other groups keep their checkbox rows.
    expect(screen.getByRole("checkbox", { name: /Live/ }).id).not.toMatch(/-chip$/);
    fireEvent.click(chips[0]!);
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ grades: [expect.any(Number)] }),
    );
  });

  it("greys out chips with no matches but still answers a tap with a toast", async () => {
    const onChange = vi.fn();
    const { container } = render(
      <>
        <Toaster />
        <FilterPanel
          filters={{ ...emptyCatalogueFilters, languages: ["Hindi"] }}
          courses={sampleCourses}
          onChange={onChange}
          onClear={vi.fn()}
          gradeChips
        />
      </>,
    );
    // The Hindi course covers Grades 6-8, so Grade 4 has no matches.
    const grade4 = container.querySelector<HTMLInputElement>("#grades-4-chip")!;
    expect(grade4).toBeEnabled();
    expect(grade4.closest("label")).toHaveClass("bg-gray-100", "text-gray-400");
    fireEvent.click(grade4);
    expect(onChange).not.toHaveBeenCalled();
    expect(
      await screen.findByText("No courses available in Grade 4 for the selected filters."),
    ).toBeInTheDocument();
  });
});

describe("filter helpers", () => {
  it("counts the active sheet filters (not subjects) for the mobile Filters badge", () => {
    expect(countActiveSheetFilters(emptyCatalogueFilters)).toBe(0);
    expect(
      countActiveSheetFilters({
        ...emptyCatalogueFilters,
        subjects: ["Python"],
        models: ["Live"],
        grades: [4, 5],
        languages: ["Hindi"],
      }),
    ).toBe(4);
  });

  it("words the toast for each kind of option", () => {
    expect(emptyOptionMessage("grades", 6)).toBe(
      "No courses available in Grade 6 for the selected filters.",
    );
    expect(emptyOptionMessage("languages", "Hindi")).toBe(
      "No courses available in Hindi for the selected filters.",
    );
    expect(emptyOptionMessage("models", "Self Learning (SL)")).toBe(
      "No Self Learning courses available for the selected filters.",
    );
  });
});
