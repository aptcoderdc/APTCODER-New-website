import type { CourseRecord } from "./courseCatalogue";

/* Pricing helpers for course cards and course pages (fields from Course Master (2)). */

export type PricedCourse = Pick<
  CourseRecord,
  | "learningModel"
  | "level"
  | "levelLabel"
  | "liveLevel"
  | "language"
  | "duration"
  | "grades"
  | "gradeFrom"
  | "gradeTo"
  | "lessons"
  | "plannedSessions"
  | "priceDisplay"
  | "priceAmount"
  | "ratePerSession"
  | "extraSessionsPolicy"
>;

export function isDisplayable(value: string | null | undefined): value is string {
  return Boolean(value?.trim() && value.trim().toLocaleLowerCase() !== "not specified");
}

/** 950 -> "₹950", 19000 -> "₹19,000" (Indian digit grouping). */
export function formatRupees(amount: number): string {
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(amount)}`;
}

/** "₹950 / session", or undefined when the workbook has no rate. */
export function perSessionLabel(course: Pick<CourseRecord, "ratePerSession">): string | undefined {
  return typeof course.ratePerSession === "number" && course.ratePerSession > 0
    ? `${formatRupees(course.ratePerSession)} / session`
    : undefined;
}

/** Total price as shown: the workbook's formatted price, else the amount formatted here. */
export function coursePriceLabel(
  course: Pick<CourseRecord, "priceDisplay" | "priceAmount">,
): string | undefined {
  if (isDisplayable(course.priceDisplay)) return course.priceDisplay;
  return typeof course.priceAmount === "number" && course.priceAmount > 0
    ? formatRupees(course.priceAmount)
    : undefined;
}

export function sessionCount(course: PricedCourse): number | undefined {
  const count = course.plannedSessions ?? course.lessons;
  return typeof count === "number" && count > 0 ? count : undefined;
}

/**
 * A course duration as shown on course pages: "6 Months" -> "Up to 6 Months" (a course may
 * finish sooner). Text that already starts with "Up to" is kept; unknown durations give
 * undefined. The workbook values themselves are never changed.
 */
export function formatCourseDuration(duration: string | null | undefined): string | undefined {
  if (!isDisplayable(duration)) return undefined;
  const text = duration.trim();
  return /^up to\b/i.test(text) ? text : `Up to ${text}`;
}
