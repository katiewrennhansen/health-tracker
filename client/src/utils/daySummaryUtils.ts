/**
 * What to show for a day (its entries) and for the month so far (its totals). Pure functions of the
 * logged lists and a `YYYY-MM-DD` day, so they can be unit tested without React or the API.
 */
import type {
  Activity,
  Alcohol,
  Illness,
  Injury,
  Travel,
} from "@health-tracker/shared";
import { differenceInCalendarDays, parseISO } from "date-fns";
import { capitalize } from "@/utils/utils";

export type LoggedLists = {
  activities: readonly Activity[];
  alcohol: readonly Alcohol[];
  illnesses: readonly Illness[];
  injuries: readonly Injury[];
  travel: readonly Travel[];
};

/** One line in the day's list, with the record it came from (for editing). */
export type DayEntry = { title: string; detail: string } & (
  | { kind: "workout"; record: Activity }
  | { kind: "alcohol"; record: Alcohol }
  | { kind: "illness"; record: Illness }
  | { kind: "injury"; record: Injury }
  | { kind: "travel"; record: Travel }
);

export type MonthToDate = {
  daysTravelling: number;
  drinks: number;
  daysInjured: number;
  daysIll: number;
};

/** Day 1 is the day something started. */
const dayOf = (startDate: string, day: string) =>
  differenceInCalendarDays(parseISO(day), parseISO(startDate)) + 1;

/**
 * Everything to list for `day`: its workouts and drinks, and any trip, illness or injury still going
 * on that day. Workouts come first, then drinks, travel, illness and injury.
 */
export const entriesForDay = (lists: LoggedLists, day: string): DayEntry[] => [
  ...lists.activities.map((record): DayEntry => ({
    kind: "workout",
    record,
    title: `${capitalize(record.type)} · ${record.durationMinutes} min`,
    detail: `Effort ${record.effort} · load ${record.durationMinutes * record.effort}`,
  })),
  ...lists.alcohol.map((record): DayEntry => ({
    kind: "alcohol",
    record,
    title: `${record.drinks} ${record.drinks === 1 ? "drink" : "drinks"}`,
    detail: "Logged for this day",
  })),
  ...lists.travel.map((record): DayEntry => ({
    kind: "travel",
    record,
    title: record.destination,
    detail: [
      `Day ${dayOf(record.startDate, day)} of trip`,
      record.altitudeM === null
        ? null
        : `${record.altitudeM.toLocaleString()} m`,
    ]
      .filter(Boolean)
      .join(" · "),
  })),
  ...lists.illnesses.map((record): DayEntry => ({
    kind: "illness",
    record,
    title: `Illness · ${capitalize(record.severity)}`,
    detail: `Day ${dayOf(record.startDate, day)} · ongoing`,
  })),
  ...lists.injuries.map((record): DayEntry => ({
    kind: "injury",
    record,
    title: `${capitalize(record.bodyArea)} injury · severity ${record.severity}/10`,
    detail: `Day ${dayOf(record.startDate, day)} · ongoing`,
  })),
];

/** Minutes as "15 h 30 m" (or "45 m" under an hour). */
export const formatDuration = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h} h ${m} m` : `${m} m`;
};
