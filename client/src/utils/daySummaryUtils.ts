/**
 * What to show for a day (its entries) and for the month so far (its totals). Pure functions of the
 * logged lists and a `YYYY-MM-DD` day, so they can be unit tested without React or the API.
 */
import {
  type Activity,
  type Alcohol,
  type Illness,
  type Injury,
  type Travel,
  isOngoingOn,
} from "@health-tracker/shared";
import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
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
  workouts: number;
  trainingMinutes: number;
  daysTravelling: number;
  drinks: number;
  daysInjured: number;
  daysIll: number;
};

/** Day 1 is the day something started. */
const dayOf = (startDate: string, day: string) =>
  differenceInCalendarDays(parseISO(day), parseISO(startDate)) + 1;

/** Whether a trip covers `day`, counting both the leaving and the return day. */
const isTravellingOn = (trip: Travel, day: string) =>
  trip.startDate <= day && (trip.endDate === null || trip.endDate >= day);

/**
 * Everything to list for `day`: its workouts and drinks, and any trip, illness or injury still going
 * on that day. Workouts come first, then drinks, travel, illness and injury.
 */
export const entriesForDay = (lists: LoggedLists, day: string): DayEntry[] => [
  ...lists.activities
    .filter((a) => a.date === day)
    .map((record): DayEntry => ({
      kind: "workout",
      record,
      title: `${capitalize(record.type)} · ${record.durationMinutes} min`,
      detail: `Effort ${record.effort} · load ${record.durationMinutes * record.effort}`,
    })),
  ...lists.alcohol
    .filter((a) => a.date === day)
    .map((record): DayEntry => ({
      kind: "alcohol",
      record,
      title: `${record.drinks} ${record.drinks === 1 ? "drink" : "drinks"}`,
      detail: "Logged for this day",
    })),
  ...lists.travel
    .filter((t) => isTravellingOn(t, day))
    .map((record): DayEntry => ({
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
  ...lists.illnesses
    .filter((i) => isOngoingOn(i, day))
    .map((record): DayEntry => ({
      kind: "illness",
      record,
      title: `Illness · ${capitalize(record.severity)}`,
      detail: `Day ${dayOf(record.startDate, day)} · ongoing`,
    })),
  ...lists.injuries
    .filter((i) => isOngoingOn(i, day))
    .map((record): DayEntry => ({
      kind: "injury",
      record,
      title: `${capitalize(record.bodyArea)} injury · severity ${record.severity}/10`,
      detail: `Day ${dayOf(record.startDate, day)} · ongoing`,
    })),
];

/** Every day from the 1st of `today`'s month up to and including `today`, as `YYYY-MM-DD`. */
const daysOfMonthSoFar = (today: string) => {
  const end = parseISO(today);
  const days: string[] = [];
  for (
    let day = parseISO(format(end, "yyyy-MM-01"));
    day <= end;
    day = addDays(day, 1)
  ) {
    days.push(format(day, "yyyy-MM-dd"));
  }
  return days;
};

/**
 * Totals from the 1st of the month to `today`. "Days" counts calendar days, so two injuries on the
 * same day count once.
 */
export const monthToDate = (lists: LoggedLists, today: string): MonthToDate => {
  const days = daysOfMonthSoFar(today);
  const first = days[0] ?? today;
  const inMonth = (date: string) => date >= first && date <= today;
  const workouts = lists.activities.filter((a) => inMonth(a.date));
  const countDays = (isOn: (day: string) => boolean) =>
    days.filter(isOn).length;

  return {
    workouts: workouts.length,
    trainingMinutes: workouts.reduce((sum, a) => sum + a.durationMinutes, 0),
    drinks: lists.alcohol
      .filter((a) => inMonth(a.date))
      .reduce((sum, a) => sum + a.drinks, 0),
    daysTravelling: countDays((day) =>
      lists.travel.some((t) => isTravellingOn(t, day)),
    ),
    daysInjured: countDays((day) =>
      lists.injuries.some((i) => isOngoingOn(i, day)),
    ),
    daysIll: countDays((day) =>
      lists.illnesses.some((i) => isOngoingOn(i, day)),
    ),
  };
};

/** Minutes as "15 h 30 m" (or "45 m" under an hour). */
export const formatDuration = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h} h ${m} m` : `${m} m`;
};
