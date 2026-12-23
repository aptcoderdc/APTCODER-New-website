/**
 * Days and times offered in the "Book a Free Class" popup: from tomorrow, Monday to Saturday,
 * 10:00 AM to 6:30 PM (IST).
 * Days are "2026-12-26" text, so they mean the same day in every time zone.
 */

/** How far ahead a class can be requested. */
const DAYS_AHEAD = 30;

/** Extra closed days (holidays), e.g. "2027-01-26". Sundays are always closed. */
export const FREE_CLASS_CLOSED_DAYS: readonly string[] = [];

/** Start times: every half hour from 10:00 AM to 6:30 PM (owner's choice, 23 Dec 2026). */
export const FREE_CLASS_TIMES = [
  "10:00 AM",
  "10:30 AM",
  "11:00 AM",
  "11:30 AM",
  "12:00 PM",
  "12:30 PM",
  "1:00 PM",
  "1:30 PM",
  "2:00 PM",
  "2:30 PM",
  "3:00 PM",
  "3:30 PM",
  "4:00 PM",
  "4:30 PM",
  "5:00 PM",
  "5:30 PM",
  "6:00 PM",
  "6:30 PM",
] as const;

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const two = (value: number) => String(value).padStart(2, "0");

/** A calendar date as "2026-12-26". */
export const toDayText = (date: Date) =>
  `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;

/** "2026-12-26" as a calendar date; undefined for anything that is not a real day. */
export function fromDayText(day: string): Date | undefined {
  const parts = day.match(DAY);
  if (!parts) return undefined;
  const date = new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]));
  return toDayText(date) === day ? date : undefined;
}

/** First and last day that can be chosen. "Today" is the day in India, where the team works. */
export function freeClassDayRange(now: Date = new Date()): { first: Date; last: Date } {
  const today = fromDayText(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now),
  )!;
  const plus = (days: number) =>
    new Date(today.getFullYear(), today.getMonth(), today.getDate() + days);
  return { first: plus(1), last: plus(DAYS_AHEAD) };
}

/** Whether a free class can be requested on this day. */
export function isFreeClassDay(day: string, now?: Date): boolean {
  const date = fromDayText(day);
  if (!date) return false;
  const { first, last } = freeClassDayRange(now);
  return (
    date >= first && date <= last && date.getDay() !== 0 && !FREE_CLASS_CLOSED_DAYS.includes(day)
  );
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS =
  "January February March April May June July August September October November December".split(
    " ",
  );

/** "2026-12-26" -> "Sat, 26 December 2026". */
export function formatFreeClassDay(day: string): string {
  const date = fromDayText(day);
  if (!date) return "";
  return `${WEEKDAYS[date.getDay()]}, ${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** As the team sees it in the Sheet's "Preferred Time" column and in the email. */
export const formatFreeClassSlot = (day: string, time: string) =>
  `${formatFreeClassDay(day)}, ${time} (IST)`;
