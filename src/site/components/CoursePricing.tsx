import {
  coursePriceLabel,
  isDisplayable,
  perSessionLabel,
  sessionCount,
  type PricedCourse,
} from "@/site/data/coursePricing";

/*
 * Course pricing is shown on course cards and here, in the registration card, only. (The
 * separate "Pricing & Sessions" breakdown on course pages was removed.)
 */

/** Price block at the top of the registration card. */
export function CoursePriceSummary({ course }: { course: PricedCourse }) {
  const price = coursePriceLabel(course);
  if (!price) return null;
  const rate = perSessionLabel(course);
  const sessions = sessionCount(course);
  return (
    <div className="mt-4 rounded-xl bg-[#FFF5F2] p-4" data-testid="registration-price">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Course price</p>
      <p className="mt-0.5 text-3xl font-black text-gray-900">{price}</p>
      {(rate || sessions) && (
        <p className="mt-1 text-sm font-semibold text-gray-700">
          {[sessions ? `${sessions} sessions` : undefined, rate].filter(Boolean).join(" · ")}
        </p>
      )}
      {isDisplayable(course.extraSessionsPolicy) && (
        <p className="mt-1 text-xs text-gray-600">Extra sessions to finish: ₹0</p>
      )}
    </div>
  );
}
