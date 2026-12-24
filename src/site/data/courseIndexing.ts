import courseIndexing from "./courseIndexing.json";
import type { CourseRecord } from "./courseCatalogue";

/**
 * Whether search engines may index a course page. The owner opened all of them on 24 Dec 2026
 * (courseIndexing.json: a route slug listed in "notIndexed" stays out). The same file decides
 * which courses are in the sitemap (scripts/site-pages.mjs).
 */
export function isCourseIndexed(
  course: Pick<CourseRecord, "routeSlug" | "offeringApproved">,
): boolean {
  if ((courseIndexing.notIndexed as string[]).includes(course.routeSlug)) return false;
  return courseIndexing.indexCourses || course.offeringApproved;
}
