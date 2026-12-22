import { sendToSheet, type SheetForms, type SheetSubmitResult } from "./sheetForms";

/**
 * Course registration requests from a course page: saved in the Sheet's "Course Registration"
 * tab (form "course_registration" in docs/google-sheets-forms/Code.gs).
 *
 * The script is deployed separately from the website. A version without that form answers
 * "invalid" and saves nothing, so the registration is then sent as a "contact" submission, which
 * every version knows: no registration is lost, whichever of the two goes live first.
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

export async function submitCourseRegistration(
  course: { id: string; title: string },
  registration: CourseRegistration,
  honeypot?: string,
): Promise<SheetSubmitResult> {
  const result = await sendToSheet(
    "course_registration",
    {
      courseTitle: course.title,
      courseId: course.id,
      studentName: registration.studentName.trim(),
      grade: registration.grade,
      email: registration.parentEmail.trim(),
      mobile: `+91${normaliseIndianMobile(registration.phone) ?? registration.phone.trim()}`,
    },
    honeypot,
  );
  if (result.ok || result.reason !== "invalid") return result;
  return sendToSheet("contact", contactFallbackPayload(course, registration), honeypot);
}

/** The same registration as a "contact" submission, with every detail in the message. */
export function contactFallbackPayload(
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
