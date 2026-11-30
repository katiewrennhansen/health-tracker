/**
 * The factors behind today's readiness (training load, sleep, alcohol, illness, injury, soreness,
 * stress, travel), each compared with the user's usual. Pure functions of the logged data and
 * "today". The hard rule lives here: fever or chest symptoms always mean rest.
 */
import { differenceInCalendarDays, format, parseISO, subDays } from "date-fns";
import type { Factor } from "../advice.ts";
import type { Alcohol } from "../alcohol.ts";
import type { CheckIn } from "../check-ins.ts";
import type { Illness } from "../illnesses.ts";
import type { Injury } from "../injuries.ts";
import type { Travel } from "../travel.ts";
import { capitalize, hours, toIsoDay } from "./helpers.ts";
import {
  type ActivityLoadInput,
  highLoadRatio,
  loadSummary,
} from "./trainingLoad.ts";

/** Everything readiness is worked out from. Lists are newest first, as the API returns them. */
export type ReadinessInputs = {
  activities: readonly ActivityLoadInput[];
  checkIns: readonly CheckInInput[];
  alcohol: readonly Pick<Alcohol, "date" | "drinks">[];
  illnesses: readonly Pick<
    Illness,
    "startDate" | "endDate" | "severity" | "symptoms"
  >[];
  injuries: readonly Pick<
    Injury,
    "startDate" | "endDate" | "bodyArea" | "severity"
  >[];
  travel: readonly Pick<
    Travel,
    "startDate" | "endDate" | "destination" | "altitudeM" | "timeZoneShift"
  >[];
};

/** The parts of a check-in the factors read. */
type CheckInInput = Pick<
  CheckIn,
  "date" | "sleepMinutes" | "soreness" | "stress"
>;

// Thresholds. Each is a training nudge based on sport-science guidance, not a medical cut-off; the
// notes say how strong the evidence is, so it's clear which are safe to tune.

/**
 * Sleep this far below the user's usual (minutes) limits readiness. The 2021 expert consensus on
 * athlete sleep recommends judging sleep against each person's own needs rather than one fixed
 * duration; the 45 minutes itself is a heuristic (no study gives a specific shortfall).
 */
const sleepShortfallMinutes = 45;
/**
 * Under this much sleep (minutes) limits readiness whatever the usual. Well supported: the 2022
 * Sports Medicine meta-analysis defines sleep restriction as 6 h or less, which reduces strength,
 * power, endurance and skill.
 */
const shortSleepMinutes = 6 * 60;
/**
 * Averaging under this much sleep (minutes) over the last 2 weeks limits readiness. Reviews link
 * under 7 h for 14+ days with a higher injury risk (about 1.7 times).
 */
const chronicSleepMinutes = 7 * 60;
const chronicSleepDays = 14;

/**
 * A soreness or stress rating this many points above the user's usual limits readiness. Wellness
 * monitoring (e.g. the Hooper Index) flags changes from each athlete's own baseline rather than a
 * fixed score; 1 point on a 1–5 scale is a simple stand-in for a z-score of about 1.
 */
const ratingAboveUsual = 1;
/** Earlier check-ins needed before the usual is trusted as a baseline. */
const minBaselineCheckIns = 7;
/** Until there's a baseline, a 1–5 rating at or above this limits readiness. */
const highRating = 4;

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

const average = (values: readonly number[]) =>
  values.length > 0
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : null;
const formatLoad = (load: number) => Math.round(load).toLocaleString();

/** Whether a trip (start date and optional "back" date) is happening on `day`, including both ends. */
const isActiveOn = (
  entry: { startDate: string; endDate: string | null },
  day: string,
) => entry.startDate <= day && (entry.endDate === null || entry.endDate >= day);

/**
 * Whether an illness or injury is still going on `day`. Its end date is the day it was over
 * ("marked healed"), so from that day on it no longer counts.
 */
export const isOngoingOn = (
  entry: { startDate: string; endDate: string | null },
  day: string,
) => entry.startDate <= day && (entry.endDate === null || entry.endDate > day);

/** Today's check-in, plus up to 14 earlier ones to compare it with. */
const checkInsAround = (
  checkIns: ReadinessInputs["checkIns"],
  todayIso: string,
) => {
  return {
    todayCheckIn: checkIns.find((c) => c.date === todayIso),
    earlier: checkIns.filter((c) => c.date < todayIso).slice(0, 14),
  };
};

const trainingLoadFactor = (
  activities: ReadinessInputs["activities"],
  today: Date,
): Factor => {
  const { sevenDayTotal, weeklyAverage, ratio } = loadSummary(
    activities,
    today,
  );
  const base = { key: "trainingLoad", label: "Training load" } as const;
  if (ratio === null) {
    return {
      ...base,
      detail:
        sevenDayTotal > 0
          ? `${formatLoad(sevenDayTotal)} this week · no earlier weeks to compare`
          : "No workouts in the last 5 weeks",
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
          "your training load has jumped sharply compared with the previous 4 weeks",
      }
    : { ...base, detail, effect: "normal" };
};

const sleepFactor = (
  checkIns: ReadinessInputs["checkIns"],
  todayIso: string,
): Factor => {
  const { todayCheckIn, earlier } = checkInsAround(checkIns, todayIso);
  const base = { key: "sleep", label: "Sleep" } as const;
  if (!todayCheckIn) {
    return { ...base, detail: "No check-in yet today", effect: "none" };
  }
  const slept = todayCheckIn.sleepMinutes;
  const usual = average(earlier.map((c) => c.sleepMinutes));
  const detail =
    usual === null ? hours(slept) : `${hours(slept)} · usual ${hours(usual)}`;

  if (usual !== null && slept <= usual - sleepShortfallMinutes) {
    return {
      ...base,
      detail,
      effect: "limits",
      reason: `you slept ${hours(usual - slept)} less than usual`,
    };
  }
  if (slept < shortSleepMinutes) {
    return {
      ...base,
      detail,
      effect: "limits",
      reason: "you slept under 6 hours",
    };
  }

  // Short sleep building up: the last 2 weeks' average, if at least half of those days were logged.
  const since = toIsoDay(subDays(parseISO(todayIso), chronicSleepDays - 1));
  const recent = checkIns.filter((c) => c.date >= since && c.date <= todayIso);
  const recentAverage = average(recent.map((c) => c.sleepMinutes));
  if (
    recent.length >= chronicSleepDays / 2 &&
    recentAverage !== null &&
    recentAverage < chronicSleepMinutes
  ) {
    return {
      ...base,
      detail,
      effect: "limits",
      reason: `you've averaged ${hours(recentAverage)} of sleep over the last 2 weeks`,
    };
  }
  return { ...base, detail, effect: "normal" };
};

/**
 * Soreness or stress: today's 1–5 rating compared with the user's usual. With enough earlier
 * check-ins it's flagged when clearly above their own baseline; before that, a high score is used.
 */
const ratingFactor = (
  key: "soreness" | "stress",
  checkIns: ReadinessInputs["checkIns"],
  todayIso: string,
): Factor => {
  const { todayCheckIn, earlier } = checkInsAround(checkIns, todayIso);
  const base = { key, label: capitalize(key) };
  if (!todayCheckIn) {
    return { ...base, detail: "No check-in yet today", effect: "none" };
  }
  const rating = todayCheckIn[key];
  const usual = average(earlier.map((c) => c[key]));
  const detail =
    usual === null
      ? `${rating} of 5`
      : `${rating} of 5 · usual ${usual.toFixed(1)}`;
  const hasBaseline = usual !== null && earlier.length >= minBaselineCheckIns;
  const isHigh = hasBaseline
    ? rating >= usual + ratingAboveUsual
    : rating >= highRating;
  return isHigh
    ? {
        ...base,
        detail,
        effect: "limits",
        reason:
          key === "soreness"
            ? "your muscles are sorer than usual"
            : "your stress is higher than usual",
      }
    : { ...base, detail, effect: "normal" };
};

const alcoholFactor = (
  alcohol: ReadinessInputs["alcohol"],
  today: Date,
): Factor => {
  const lastNight = toIsoDay(subDays(today, 1));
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
    : { ...base, detail, effect: "normal" };
};

/** Worst-first order for picking the illness to describe. */
const illnessSeverityOrder: Record<Illness["severity"], number> = {
  mild: 0,
  moderate: 1,
  severe: 2,
};

const illnessFactor = (
  illnesses: ReadinessInputs["illnesses"],
  todayIso: string,
): Factor => {
  const active = illnesses.filter((illness) => isOngoingOn(illness, todayIso));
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
  injuries: ReadinessInputs["injuries"],
  today: Date,
  todayIso: string,
): Factor => {
  const active = injuries.filter((injury) => isOngoingOn(injury, todayIso));
  if (active.length === 0) {
    return {
      key: "injury",
      label: "Injury",
      detail: "None active",
      effect: "none",
    };
  }
  const worst = active.reduce((a, b) => (b.severity > a.severity ? b : a));
  const day = differenceInCalendarDays(today, parseISO(worst.startDate)) + 1;
  return {
    key: "injury",
    label: `${capitalize(worst.bodyArea)} injury`,
    detail: `Severity ${worst.severity}/10 · day ${day}`,
    effect: "limits",
    reason: `your ${worst.bodyArea} injury is still healing`,
  };
};

const travelFactor = (
  trips: ReadinessInputs["travel"],
  today: Date,
  todayIso: string,
): Factor => {
  const base = { key: "travel", label: "Travel" } as const;
  const current = trips.find((trip) => isActiveOn(trip, todayIso));

  if (current) {
    const shift = current.timeZoneShift ?? 0;
    const daysThere = differenceInCalendarDays(
      today,
      parseISO(current.startDate),
    );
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
  const detail = `At home · back from ${lastTrip.destination} ${format(parseISO(lastTrip.endDate), "MMM d")}`;
  // Coming home reverses the trip's shift: back east after heading west takes longer to adjust.
  const homewardShift = -(lastTrip.timeZoneShift ?? 0);
  const daysBack = differenceInCalendarDays(today, parseISO(lastTrip.endDate));
  if (
    Math.abs(homewardShift) >= bigTimeZoneShift &&
    daysBack < jetLagDays(homewardShift)
  ) {
    return {
      ...base,
      detail,
      effect: "limits",
      reason: "you're still getting over jet lag",
    };
  }
  return { ...base, detail, effect: "none" };
};

/** Every factor, in the order they're listed on the dashboard. */
export const readinessFactors = (
  inputs: ReadinessInputs,
  today: Date,
): Factor[] => {
  const todayIso = toIsoDay(today);
  return [
    trainingLoadFactor(inputs.activities, today),
    sleepFactor(inputs.checkIns, todayIso),
    alcoholFactor(inputs.alcohol, today),
    illnessFactor(inputs.illnesses, todayIso),
    injuryFactor(inputs.injuries, today, todayIso),
    ratingFactor("soreness", inputs.checkIns, todayIso),
    ratingFactor("stress", inputs.checkIns, todayIso),
    travelFactor(inputs.travel, today, todayIso),
  ];
};
