import { format } from "date-fns";

/** A local calendar day as `YYYY-MM-DD`, the format every logged date is stored in. */
export const toIsoDay = (day: Date) => format(day, "yyyy-MM-dd");

/** "knee" → "Knee". */
export const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

/** Minutes as hours to one decimal place, e.g. 366 → "6.1 h". */
export const hours = (minutes: number) => `${(minutes / 60).toFixed(1)} h`;
