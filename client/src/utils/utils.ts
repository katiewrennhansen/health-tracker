import { differenceInCalendarDays, format, parseISO } from "date-fns";

/** Today in the user's time zone, as YYYY-MM-DD (the "en-CA" locale formats dates that way). */
export const today = (): string => {
  return new Date().toLocaleDateString("en-CA");
};

export const hours = (minutes: number) => `${(minutes / 60).toFixed(1)} h`;

/** A stored `YYYY-MM-DD` date as shown in tables, e.g. "Nov 18 2026". */
export const formatDate = (isoDate: string) =>
  format(parseISO(isoDate), "MMM dd yyyy");

/** A whole number with thousands separators, e.g. 1484.6 → "1,485". */
export const formatNumber = (value: number) =>
  Math.round(value).toLocaleString();

/** "knee" → "Knee". */
export const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

/** Day number of something that started on `startDate`: 1 on the day it started. */
export const dayNumber = (startDate: string) =>
  differenceInCalendarDays(new Date(), parseISO(startDate)) + 1;
