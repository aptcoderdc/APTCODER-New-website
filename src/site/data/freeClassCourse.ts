import { formatCourseGrades, getCourseGrades, type CourseRecord } from "./courseCatalogue";
import { FREE_CLASS_LANGUAGES, type FreeClassCourse } from "./freeClass";

/**
 * What the popup needs to know about a catalogue course. (Kept apart from
 * ./freeClass so the popup, which is on every page, does not load the whole catalogue.)
 */
export function toFreeClassCourse(course: CourseRecord): FreeClassCourse {
  return {
    id: course.id,
    title: course.title,
    grades: getCourseGrades(course),
    gradeLabel: formatCourseGrades(course),
    language: FREE_CLASS_LANGUAGES.find((language) => language === course.language),
  };
}
