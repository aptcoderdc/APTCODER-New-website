import type { SheetForms } from "./sheetForms";

/**
 * Course registration requests from a course page.
 *
 * The Google Sheet's Apps Script (docs/google-sheets-forms/Code.gs) only saves the columns of the
 * forms it already knows, and it is deployed separately, so registrations are sent as a
 * "contact" submission: they land in the Sheet's Contact tab with "Regarding" set to
 * "Course registration: <course title> (<course ID>)", and the message repeats every detail.
 * A dedicated tab would need a new form in Code.gs and a new deployment (owner's decision).
 */
export type CourseRegistration = {
  studentName: string;
  grade: string;
  parentEmail: string;
  /** Ten-digit Indian mobile number, without +91. */
  phone: string;
};

export const COURSE_REGISTRATION_TOPIC_PREFIX = "Course registration";

/** Ten digits starting 6-9 (Indian mobile numbers), after removing spaces and dashes. */
export function normaliseIndianMobile(value: string): string | null {
  const digits = value.replace(/[\s-]/g, "").replace(/^(\+?91)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

export function courseRegistrationPayload(
  course: { id: string; title: string },
  registration: CourseRegistration,
): SheetForms["contact"] {
  const studentName = registration.studentName.trim();
  const email = registration.parentEmail.trim();
  const phone = `+91 ${normaliseIndianMobile(registration.phone) ?? registration.phone.trim()}`;
  return {
    fullName: studentName,
    email,
    phone,
    role: "Parent / Guardian",
    topic: `${COURSE_REGISTRATION_TOPIC_PREFIX}: ${course.title} (${course.id})`,
    message: [
      "Course registration request from the course page.",
      `Course: ${course.title}`,
      `Course ID: ${course.id}`,
      `Student name: ${studentName}`,
      `Grade: ${registration.grade}`,
      `Parent email: ${email}`,
      `Phone: ${phone}`,
    ].join("\n"),
  };
}
