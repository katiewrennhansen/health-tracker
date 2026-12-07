/** Small formatting helpers for the day and month summaries, unit tested without React. */
import { differenceInCalendarDays, parseISO } from "date-fns";

/** Which day of something `day` is, counting the day it started as day 1 (e.g. "Day 3 of trip"). */
export const dayOf = (startDate: string, day: string) =>
  differenceInCalendarDays(parseISO(day), parseISO(startDate)) + 1;

/** Minutes as "15 h 30 m" (or "45 m" under an hour). */
export const formatDuration = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h} h ${m} m` : `${m} m`;
};
