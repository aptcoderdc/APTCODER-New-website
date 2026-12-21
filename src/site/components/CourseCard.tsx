import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Code2, Languages, ListChecks } from "lucide-react";
import { formatCourseGrades, type CourseRecord } from "@/site/data/courseCatalogue";
import { useFreeClass } from "@/site/components/freeClass/FreeClassContext";

function isDisplayable(value: string | null | undefined): value is string {
  return Boolean(value?.trim() && value.trim().toLocaleLowerCase() !== "not specified");
}

function displayLearningModel(value: string): string | undefined {
  if (
    ["live", "assisted learning (al)", "self learning (sl)"].includes(value.toLocaleLowerCase())
  ) {
    return value.replace(/\s*\([^)]*\)/g, "");
  }
  return undefined;
}

/** One card detail (icon + value); nothing when the value is unknown. */
function CardDetail({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Languages;
  label: string;
  value: string | undefined;
}) {
  if (!value) return null;
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[#E8401C]" />
      <dt className="sr-only">{label}</dt>
      <dd className="whitespace-nowrap leading-snug">{value}</dd>
    </div>
  );
}

export default function CourseCard({ course }: { course: CourseRecord }) {
  // If an image file is missing, fall back to the neutral placeholder instead of a broken image.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const language = isDisplayable(course.language) ? course.language : undefined;
  const lessons = typeof course.lessons === "number" ? `${course.lessons} lessons` : undefined;
  const gradeLabel = formatCourseGrades(course);
  // Price, once the catalogue has one; until then the card points to the free trial class.
  const price = isDisplayable(course.priceDisplay) ? course.priceDisplay : undefined;
  const openFreeClass = useFreeClass();

  // The title link stretches over the whole card (after:absolute), so the card stays one big
  // link while the "Book Free Trial" button can sit on top of it as a separate control.
  return (
    <article className="group relative flex h-full flex-row flex-wrap overflow-hidden sm:flex-nowrap rounded-2xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-lg has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-[#E8401C] sm:flex-col">
      {/* Phones (below 640px): a compact row, thumbnail on the left and details on the right,
          with the two buttons across the full card width below. From 640px: the tall card. */}
      <div className="relative aspect-video w-[38%] shrink-0 self-start overflow-hidden bg-[#FFF5F2] max-sm:m-3 max-sm:rounded-xl sm:w-full">
        {course.thumbnailUrl && failedSrc !== course.thumbnailUrl ? (
          <img
            src={course.thumbnailUrl}
            alt={course.title}
            width={1280}
            height={720}
            loading="lazy"
            decoding="async"
            onError={() => setFailedSrc(course.thumbnailUrl ?? null)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-full w-full items-center justify-center bg-[#F7F8FA] text-[#E8401C]"
          >
            <Code2 className="h-10 w-10 opacity-70" />
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col py-3 pr-3 sm:p-5">
        {/* Grade and learning model: in the text on phones, over the image from 640px. */}
        <div className="mb-1.5 flex flex-wrap items-start gap-1.5 sm:absolute sm:inset-x-3 sm:top-3 sm:mb-0 sm:flex-nowrap sm:justify-between sm:gap-2">
          {gradeLabel && (
            <span className="rounded-full bg-[#FFF5F2] px-2.5 py-0.5 text-xs font-bold text-gray-800 sm:bg-white sm:px-3 sm:py-1 sm:shadow-sm">
              {gradeLabel}
            </span>
          )}
          {displayLearningModel(course.learningModel) && (
            <span className="rounded-full bg-[#FFF5F2] px-2.5 py-0.5 text-xs font-bold text-gray-800 sm:bg-white sm:px-3 sm:py-1 sm:shadow-sm">
              {displayLearningModel(course.learningModel)}
            </span>
          )}
        </div>

        {/* Course titles are product names and stay in English in the Hindi view. */}
        <h2
          className="line-clamp-2 text-base font-black leading-snug text-gray-900 sm:text-lg sm:leading-normal"
          data-translate="no"
        >
          <Link
            to="/courses/$slug"
            params={{ slug: course.routeSlug }}
            aria-label={`View course: ${course.title}`}
            className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          >
            {course.title}
          </Link>
        </h2>
        {course.shortDescription && (
          <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-relaxed text-gray-600">
            {course.shortDescription}
          </p>
        )}

        {/* Pinned to the bottom of the text, so it lines up across a row of cards: one line of
            details (language | lessons), then the price. */}
        <div className="mt-auto pt-2 sm:pt-5">
          {(language || lessons) && (
            <dl className="flex flex-nowrap items-center gap-x-3 text-xs text-gray-600 [&>div+div]:border-l [&>div+div]:border-gray-300 [&>div+div]:pl-3">
              <CardDetail icon={Languages} label="Language" value={language} />
              <CardDetail icon={ListChecks} label="Lessons" value={lessons} />
            </dl>
          )}
          {/* Price once the catalogue has one; otherwise the free trial cue. */}
          <p className="mt-2 text-sm font-black leading-snug text-gray-900 sm:mt-3 sm:text-base">
            {price ?? (
              <span className="text-xs font-semibold text-[#E8401C]">
                Free trial class available
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Two equal buttons on one line, across the whole card on phones and under the text from
          640px. "View Course" is a visual cue: the whole card is already the course link (the
          title link stretches over it). The text size follows the space available. */}
      <div className="@container w-full max-sm:basis-full px-3 pb-3 sm:px-5 sm:pb-5">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={openFreeClass}
            aria-haspopup="dialog"
            aria-label={`Book a free trial class for ${course.title}`}
            className="relative z-10 inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full bg-[#E8401C] px-2 text-xs font-bold text-white transition-colors hover:bg-[#C73516] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8401C] focus-visible:ring-offset-2 @[15rem]:text-sm"
          >
            Book Free Trial
          </button>
          <span className="inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full border border-[#E8401C] px-2 text-xs font-bold text-[#E8401C] transition-colors group-hover:bg-[#E8401C] group-hover:text-white @[15rem]:text-sm">
            View Course
            <span aria-hidden="true" className="ml-1.5">
              →
            </span>
          </span>
        </div>
      </div>
    </article>
  );
}
