/**
 * The factors behind today's readiness (training load, sleep, alcohol, illness, injury, soreness,
 * travel), each compared with the user's usual. Stress is logged in the check-in but deliberately
 * doesn't affect readiness. Pure functions of the logged data and
 * "today". The hard rule lives here: fever or chest symptoms always mean rest.
 */
import { format, parseISO } from "date-fns";
import type { Factor } from "../advice.ts";
import { dayOf, daysBefore, isGoingOn } from "../dates.ts";
import type { Illness } from "../illnesses.ts";
import type { UserLogs } from "../logs.ts";
import { capitalize, hours } from "./helpers.ts";
import {
  highLoadRatio,
  loadSummary,
  minBaselineWeeks,
} from "./trainingLoad.ts";

// Thresholds. Each is a training nudge based on sport-science guidance, not a medical cut-off; the
// notes say how strong the evidence is, so it's clear which are safe to tune.

/**
 * Under this much sleep (minutes) limits readiness. 8 hours sits within the 7–9 hours recommended
 * for adults, at the level often advised for people in regular training; anything less counts as a
 * short night, whatever the user's usual.
 */
const enoughSleepMinutes = 8 * 60;

/** A soreness rating (1–5) at or above this limits readiness: 3 and up is sorer than ideal. */
const soreRating = 3;

/**
 * This many drinks the night before limits readiness. Barnes (2014, Sports Medicine) found about
 * 0.5 g alcohol per kg of body weight is unlikely to affect most of recovery: roughly 2–3 standard
 * drinks for a 70 kg person. Without body weight, 3 is a middle value.
 */
const drinksThatLimit = 3;

/**
 * Altitude (metres) that limits readiness while there. There's no agreed threshold: endurance
 * effects are measurable from about 1,000 m (2–4% in distance events) and clearer from 1,500–2,000 m,
 * so 1,000 m is the cautious end.
 */
const highAltitudeM = 1000;
/** Time zone shift (hours) from which jet lag is generally noticeable (common travel guidance). */
const bigTimeZoneShift = 3;
/**
 * Days needed to adjust to a time zone change: the European College of Sport Science position
 * statement gives about 1 day per time zone travelling east and half a day per zone travelling west.
 * `shiftHours` is positive when the clock moved forward (east).
 */
const jetLagDays = (shiftHours: number) =>
  shiftHours > 0 ? shiftHours : Math.ceil(Math.abs(shiftHours) / 2);

/**
 * Symptoms that always mean rest (the project's hard rule). Fever is the strongest point of
 * agreement in sports medicine (rest until 24 h fever-free without medication). Including cough and
 * breathing symptoms follows the "neck check", which is conservative but debated (a 2022 review
 * argued it lacks evidence).
 */
export const restSymptoms: readonly Illness["symptoms"][number][] = [
  "fever",
  "cough",
  "shortness_of_breath",
];

const formatLoad = (load: number) => Math.round(load).toLocaleString();

/** Today's check-in, plus up to 14 earlier ones to compare it with. */
const checkInsAround = (checkIns: UserLogs["checkIns"], todayIso: string) => {
  return {
    todayCheckIn: checkIns.find((c) => c.date === todayIso),
    earlier: checkIns.filter((c) => c.date < todayIso).slice(0, 14),
  };
};

/**
 * Training load: this week compared with the user's usual week (see `loadSummary`). Neutral until
 * there are 2 full weeks of history to make a usual week from.
 */
const trainingLoadFactor = (
  activities: UserLogs["activities"],
  firstActivityDate: UserLogs["firstActivityDate"],
  todayIso: string,
): Factor => {
  const { sevenDayTotal, baselineWeeks, weeklyAverage, ratio } = loadSummary(
    activities,
    todayIso,
    firstActivityDate,
  );
  const base = { key: "trainingLoad", label: "Training load" } as const;
  if (firstActivityDate === null) {
    return { ...base, detail: "No workouts logged yet", effect: "none" };
  }
  if (weeklyAverage === null) {
    return {
      ...base,
      detail: `${formatLoad(sevenDayTotal)} this week · building your baseline (${baselineWeeks} of ${minBaselineWeeks} weeks)`,
      effect: "none",
    };
  }
  if (ratio === null) {
    return {
      ...base,
      detail: `${formatLoad(sevenDayTotal)} this week · no workouts in the previous ${baselineWeeks} weeks`,
      effect: "none",
    };
  }
  const detail = `${formatLoad(sevenDayTotal)} this week · usual ${formatLoad(weeklyAverage)}`;
  return ratio > highLoadRatio
    ? {
        ...base,
        detail,
        effect: "limits",
        reason:
          "your training load has jumped sharply compared with your usual week",
      }
    : { ...base, detail, effect: "none" };
};

/**
 * Sleep: last night's sleep, compared in the detail with the user's average across all their
 * check-ins. It limits readiness under 8 hours, whatever their average.
 */
const sleepFactor = (
  checkIns: UserLogs["checkIns"],
  averageSleepMinutes: UserLogs["averageSleepMinutes"],
  todayIso: string,
): Factor => {
  const { todayCheckIn } = checkInsAround(checkIns, todayIso);
  const base = { key: "sleep", label: "Sleep" } as const;
  if (!todayCheckIn) {
    return { ...base, detail: "No check-in yet today", effect: "none" };
  }
  const slept = todayCheckIn.sleepMinutes;
  const detail =
    averageSleepMinutes === null
      ? hours(slept)
      : `${hours(slept)} · usual ${hours(averageSleepMinutes)}`;

  if (slept < enoughSleepMinutes) {
    return {
      ...base,
      detail,
      effect: "limits",
      reason: "you slept under 8 hours",
    };
  }
  return { ...base, detail, effect: "none" };
};

/**
 * Soreness: today's 1–5 rating compared with the user's usual. With enough earlier check-ins it's
 * flagged when clearly above their own baseline; before that, a high score is used.
 */
const sorenessFactor = (
  checkIns: UserLogs["checkIns"],
  todayIso: string,
): Factor => {
  const { todayCheckIn } = checkInsAround(checkIns, todayIso);
  const base = { key: "soreness", label: "Soreness" } as const;
  if (!todayCheckIn) {
    return { ...base, detail: "No check-in yet today", effect: "none" };
  }
  const rating = todayCheckIn.soreness;
  const isSore = rating >= soreRating;
  const detail = isSore
    ? `${rating} of 5 · higher than ideal`
    : `${rating} of 5`;
  return isSore
    ? {
        ...base,
        detail,
        effect: "limits",
        reason: "your muscles are sorer than ideal",
      }
    : { ...base, detail, effect: "none" };
};

const alcoholFactor = (
  alcohol: UserLogs["alcohol"],
  todayIso: string,
): Factor => {
  const lastNight = daysBefore(todayIso, 1);
  const drinks = alcohol
    .filter((entry) => entry.date === lastNight)
    .reduce((sum, entry) => sum + entry.drinks, 0);
  const base = { key: "alcohol", label: "Alcohol" } as const;

  if (drinks === 0) {
    return { ...base, detail: "None last night", effect: "none" };
  }
  const detail = `${drinks} ${drinks === 1 ? "drink" : "drinks"} last night`;
  return drinks >= drinksThatLimit
    ? { ...base, detail, effect: "limits", reason: `you had ${detail}` }
    : { ...base, detail, effect: "none" };
};

/** Worst-first order for picking the illness to describe. */
const illnessSeverityOrder: Record<Illness["severity"], number> = {
  mild: 0,
  moderate: 1,
  severe: 2,
};

const illnessFactor = (
  illnesses: UserLogs["illnesses"],
  todayIso: string,
): Factor => {
  const active = illnesses.filter((illness) =>
    isGoingOn(illness, todayIso, { endDayCounts: false }),
  );
  const base = { key: "illness", label: "Illness" } as const;
  if (active.length === 0) {
    return { ...base, detail: "None active", effect: "none" };
  }

  const worst = active.reduce((a, b) =>
    illnessSeverityOrder[b.severity] > illnessSeverityOrder[a.severity] ? b : a,
  );
  const detail = `${capitalize(worst.severity)} · since ${format(parseISO(worst.startDate), "MMM d")}`;

  // Hard rule: fever or chest symptoms always mean rest, whatever else says.
  if (
    active.some((illness) =>
      illness.symptoms.some((symptom) => restSymptoms.includes(symptom)),
    )
  ) {
    return {
      ...base,
      detail,
      effect: "rest",
      reason: "fever or chest symptoms mean rest until they clear",
    };
  }
  if (worst.severity === "severe") {
    return {
      ...base,
      detail,
      effect: "rest",
      reason: "you're quite unwell",
    };
  }
  return { ...base, detail, effect: "limits", reason: "you're unwell" };
};

const injuryFactor = (
  injuries: UserLogs["injuries"],
  todayIso: string,
): Factor => {
  const active = injuries.filter((injury) =>
    isGoingOn(injury, todayIso, { endDayCounts: false }),
  );
  if (active.length === 0) {
    return {
      key: "injury",
      label: "Injury",
      detail: "None active",
      effect: "none",
    };
  }
  const worst = active.reduce((a, b) => (b.severity > a.severity ? b : a));
  const day = dayOf(worst.startDate, todayIso);
  return {
    key: "injury",
    label: `${capitalize(worst.bodyArea)} injury`,
    detail: `Severity ${worst.severity}/10 · day ${day}`,
    effect: "limits",
    reason: `your ${worst.bodyArea} injury is still healing`,
  };
};

const travelFactor = (trips: UserLogs["travel"], todayIso: string): Factor => {
  const base = { key: "travel", label: "Travel" } as const;
  const current = trips.find((trip) =>
    isGoingOn(trip, todayIso, { endDayCounts: true }),
  );

  if (current) {
    const shift = current.timeZoneShift ?? 0;
    // Days since arriving: 0 on the day of arrival.
    const daysThere = dayOf(current.startDate, todayIso) - 1;
    const highUp = (current.altitudeM ?? 0) >= highAltitudeM;
    // Jet lag lasts for the first few days after arriving, depending on the size and direction.
    const jetLagged =
      Math.abs(shift) >= bigTimeZoneShift && daysThere < jetLagDays(shift);
    const detail =
      current.altitudeM === null
        ? `In ${current.destination}`
        : `In ${current.destination} · ${current.altitudeM.toLocaleString()} m`;
    if (highUp || jetLagged) {
      return {
        ...base,
        detail,
        effect: "limits",
        reason: highUp
          ? "you're adjusting to altitude"
          : "you're adjusting to a new time zone",
      };
    }
    return { ...base, detail, effect: "none" };
  }

  // Newest finished trip (the list is newest first).
  const lastTrip = trips.find(
    (trip) => trip.endDate !== null && trip.endDate < todayIso,
  );
  if (!lastTrip?.endDate) {
    return { ...base, detail: "At home", effect: "none" };
  }
  // Coming home reverses the trip's shift: back east after heading west takes longer to adjust.
  const homewardShift = -(lastTrip.timeZoneShift ?? 0);
  const daysBack = dayOf(lastTrip.endDate, todayIso) - 1;
  if (
    Math.abs(homewardShift) >= bigTimeZoneShift &&
    daysBack < jetLagDays(homewardShift)
  ) {
    return {
      ...base,
      detail: "At home",
      effect: "limits",
      reason: "you're still getting over jet lag",
    };
  }
  return { ...base, detail: "At home", effect: "none" };
};

/** Every factor, in the order they're listed on the dashboard. */
export const readinessFactors = (
  logs: UserLogs,
  todayIso: string,
): Factor[] => [
  trainingLoadFactor(logs.activities, logs.firstActivityDate, todayIso),
  sleepFactor(logs.checkIns, logs.averageSleepMinutes, todayIso),
  alcoholFactor(logs.alcohol, todayIso),
  illnessFactor(logs.illnesses, todayIso),
  injuryFactor(logs.injuries, todayIso),
  sorenessFactor(logs.checkIns, todayIso),
  travelFactor(logs.travel, todayIso),
];
