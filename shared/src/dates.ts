/**
 * Calendar-day arithmetic on `YYYY-MM-DD` dates, the format every logged date is stored in, and
 * the one rule for whether a trip, illness or injury is going on on a day. Used by the readiness
 * rules, the week summary, the server's queries and the client, so they all count days the same way.
 */
import { differenceInCalendarDays, parseISO } from "date-fns";

/** Something with a start date and an optional end date: a trip, an illness or an injury. */
export type Span = { startDate: string; endDate: string | null };

/** Whether a span's end date is one of its days. */
export type EndDayCounts = {
  /**
   * True for trips, whose end date is the day you travel home. False for illnesses and injuries,
   * whose end date is the first day it's over ("marked healed").
   */
  endDayCounts: boolean;
};

/** Days in a week: the week is the 7 days ending on (and including) today. */
export const daysInWeek = 7;

/** The calendar date `days` days before `date`. Dates only, so UTC arithmetic is exact. */
export const daysBefore = (date: string, days: number) => {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - days);
  return day.toISOString().slice(0, 10);
};

/** Every date from `from` to `to`, both included, oldest first. */
export const datesFrom = (from: string, to: string) => {
  const dates: string[] = [];
  for (let date = from; date <= to; date = daysBefore(date, -1)) {
    dates.push(date);
  }
  return dates;
};

/** The week ending on `date` (the user's today): `date` and the 6 days before it. */
export const weekEnding = (date: string) => ({
  from: daysBefore(date, daysInWeek - 1),
  to: date,
});

/** Which day of something `day` is, counting the day it started as day 1 ("day 3 of the trip"). */
export const dayOf = (startDate: string, day: string) =>
  differenceInCalendarDays(parseISO(day), parseISO(startDate)) + 1;

/** Whether a span is going on on `day`: it has started, and hasn't ended (see `endDayCounts`). */
export const isGoingOn = (
  span: Span,
  day: string,
  { endDayCounts }: EndDayCounts,
) =>
  span.startDate <= day &&
  (span.endDate === null ||
    (endDayCounts ? span.endDate >= day : span.endDate > day));

/**
 * How many days from `from` to `to` (both included) have at least one span going on. Each day
 * counts once, however many spans cover it.
 */
export const daysCovered = (
  spans: readonly Span[],
  from: string,
  to: string,
  endDayCounts: EndDayCounts,
) =>
  datesFrom(from, to).filter((day) =>
    spans.some((span) => isGoingOn(span, day, endDayCounts)),
  ).length;
