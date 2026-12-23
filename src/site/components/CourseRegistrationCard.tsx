import { useId, useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { normaliseIndianMobile, submitCourseRegistration } from "@/site/api/courseRegistration";
import { SELF_REGISTRATION_OPEN, SIGN_IN_URL, SIGN_UP_URL } from "@/site/data/contact";
import {
  displayLearningModel,
  formatCourseGrades,
  getCourseGrades,
  type CourseRecord,
} from "@/site/data/courseCatalogue";
import { isDisplayable } from "@/site/data/coursePricing";
import { toFreeClassCourse } from "@/site/data/freeClassCourse";
import { FIELD_TEXT } from "./formFieldStyles";
import { CoursePriceSummary } from "./CoursePricing";
import { useFreeClass } from "./freeClass/FreeClassContext";

const FIELD = `w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 ${FIELD_TEXT} text-gray-900 outline-none focus:border-[#E8401C] focus:ring-2 focus:ring-[#E8401C]/20`;
const LABEL = "mb-1.5 block text-sm font-bold text-gray-900";

/**
 * Registration for one course: saved in the Google Sheet, tagged with the course ID and title.
 * The selected course and its price (when the workbook has one) sit at the top, next to the free trial and
 * registration buttons.
 */
export default function CourseRegistrationCard({
  course,
  selfRegistrationOpen = SELF_REGISTRATION_OPEN,
}: {
  course: Pick<CourseRecord, "id" | "title" | "grades" | "gradeFrom" | "gradeTo"> &
    Partial<CourseRecord>;
  selfRegistrationOpen?: boolean;
}) {
  const ids = useId();
  const openFreeClass = useFreeClass();
  const courseGrades = getCourseGrades(course as CourseRecord);
  const gradeChoices = (
    courseGrades.length ? courseGrades : Array.from({ length: 12 }, (_, i) => i + 1)
  ).map((grade) => `Grade ${grade}`);

  // Several courses share a title, so these tell the selected one apart.
  const details = [
    formatCourseGrades(course as CourseRecord),
    displayLearningModel(course.learningModel),
    isDisplayable(course.language) ? course.language : undefined,
  ].filter((detail): detail is string => Boolean(detail));

  const [studentName, setStudentName] = useState("");
  const [grade, setGrade] = useState(gradeChoices.length === 1 ? gradeChoices[0]! : "");
  const [parentEmail, setParentEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [phoneError, setPhoneError] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === "sending") return;
    if (!normaliseIndianMobile(phone)) {
      setPhoneError(true);
      return;
    }
    setPhoneError(false);
    setStatus("sending");
    const result = await submitCourseRegistration(
      course,
      { studentName, grade, parentEmail, phone },
      website,
    );
    if (result.ok) {
      setStatus("sent");
      toast.success("Registration received. Our team will contact you shortly.");
    } else {
      setStatus("failed");
    }
  };

  return (
    <section
      id="register"
      aria-labelledby={`${ids}-title`}
      className="scroll-mt-24 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
      data-course-id={course.id}
    >
      <h2 id={`${ids}-title`} className="text-lg font-black text-gray-900">
        Course Registration
      </h2>
      <p className="mt-1 text-sm text-gray-600">
        Fill in your details and our team will contact you to get started.
      </p>
      <div
        role="group"
        aria-label="Selected course"
        data-testid="selected-course"
        className="mt-4 flex items-start gap-3 rounded-xl border-2 border-[#E8401C] bg-white p-4"
      >
        <CheckCircle2 aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#E8401C]" />
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            Selected course
          </p>
          <p className="mt-0.5 font-black leading-snug text-gray-900" data-translate="no">
            {course.title}
          </p>
          {details.length > 0 && (
            <p className="mt-1 flex flex-wrap gap-x-1.5 text-sm font-semibold text-gray-700">
              {details.map((detail, index) => (
                <span key={detail} className="inline-flex gap-x-1.5">
                  {index > 0 && <span aria-hidden="true">·</span>}
                  <span>{detail}</span>
                </span>
              ))}
            </p>
          )}
        </div>
      </div>
      <CoursePriceSummary course={course as CourseRecord} />
      <button
        type="button"
        onClick={() => openFreeClass(toFreeClassCourse(course as CourseRecord))}
        aria-haspopup="dialog"
        className="mt-3 min-h-11 w-full rounded-full border border-gray-300 px-5 text-sm font-bold text-gray-800 hover:border-[#E8401C] hover:text-[#E8401C]"
      >
        Book a Free Trial Class
      </button>

      {status === "sent" ? (
        <div role="status" className="mt-4 rounded-xl bg-[#FFF5F2] p-4 text-sm text-gray-800">
          <p className="font-bold text-gray-900">Thank you! Your registration was received.</p>
          <p className="mt-1">
            We will contact you at {parentEmail.trim()} or on +91 {normaliseIndianMobile(phone)}.
          </p>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-3.5">
          {/* Spam trap: hidden from people, so only bots fill it in. */}
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
            className="hidden"
          />
          <input type="hidden" name="courseId" value={course.id} />
          <input type="hidden" name="courseTitle" value={course.title} />
          <div>
            <label htmlFor={`${ids}-student`} className={LABEL}>
              Student Name
            </label>
            <input
              id={`${ids}-student`}
              required
              maxLength={120}
              autoComplete="off"
              value={studentName}
              onChange={(event) => setStudentName(event.target.value)}
              className={FIELD}
            />
          </div>
          <div>
            <label htmlFor={`${ids}-grade`} className={LABEL}>
              Grade
            </label>
            <select
              id={`${ids}-grade`}
              required
              value={grade}
              onChange={(event) => setGrade(event.target.value)}
              className={FIELD}
            >
              <option value="" disabled>
                Select grade
              </option>
              {gradeChoices.map((choice) => (
                <option key={choice} value={choice}>
                  {choice}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`${ids}-email`} className={LABEL}>
              Parent Email
            </label>
            <input
              id={`${ids}-email`}
              type="email"
              required
              maxLength={200}
              autoComplete="email"
              value={parentEmail}
              onChange={(event) => setParentEmail(event.target.value)}
              className={FIELD}
            />
          </div>
          <div>
            <label htmlFor={`${ids}-phone`} className={LABEL}>
              Phone
            </label>
            <div
              className={`flex overflow-hidden rounded-xl border bg-white focus-within:border-[#E8401C] focus-within:ring-2 focus-within:ring-[#E8401C]/20 ${
                phoneError ? "border-red-500" : "border-gray-200"
              }`}
            >
              <span
                aria-hidden="true"
                className={`flex items-center border-r border-gray-200 bg-gray-50 px-3 font-semibold text-gray-700 ${FIELD_TEXT}`}
              >
                +91
              </span>
              <input
                id={`${ids}-phone`}
                type="tel"
                inputMode="numeric"
                required
                maxLength={14}
                autoComplete="tel-national"
                aria-label="Phone (+91)"
                aria-invalid={phoneError || undefined}
                aria-describedby={phoneError ? `${ids}-phone-error` : undefined}
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className={`min-w-0 flex-1 px-3.5 py-2.5 ${FIELD_TEXT} text-gray-900 outline-none`}
              />
            </div>
            {phoneError && (
              <p id={`${ids}-phone-error`} className="mt-1 text-xs font-semibold text-red-600">
                Enter a 10-digit mobile number.
              </p>
            )}
          </div>
          {status === "failed" && (
            <p role="alert" className="text-sm font-semibold text-red-600">
              Sorry, your registration could not be sent. Please try again.
            </p>
          )}
          <button
            type="submit"
            disabled={status === "sending"}
            className="min-h-12 w-full rounded-full bg-[#E8401C] px-5 font-bold text-white hover:bg-[#C73516] disabled:opacity-70"
          >
            {status === "sending" ? "Sending…" : "Register for this Course"}
          </button>
        </form>
      )}

      <div className="mt-4 space-y-2 border-t border-gray-100 pt-4 text-sm">
        {selfRegistrationOpen && (
          <a
            href={SIGN_UP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 w-full items-center justify-center rounded-full border border-[#E8401C] px-5 font-bold text-[#E8401C] hover:bg-[#FFF5F2]"
          >
            Register on Student Portal →
          </a>
        )}
        <a
          href={SIGN_IN_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-11 items-center justify-center font-semibold text-gray-700 underline underline-offset-2 hover:text-[#E8401C]"
        >
          Sign In on Student Portal →
        </a>
      </div>
    </section>
  );
}
