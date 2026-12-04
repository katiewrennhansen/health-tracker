import {
  check,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  date,
  index,
  uuid,
  unique,
  real,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const activityType = pgEnum("activity_type", [
  "run",
  "ride",
  "swim",
  "lift",
  "walk",
  "hike",
  "other",
]);

export const activities = pgTable(
  "activities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    date: date("date", { mode: "string" }).notNull(), // stays 'YYYY-MM-DD'
    type: activityType("type").notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    effort: integer("effort").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    // Serves "this user's activities, newest first".
    index("activities_user_date_idx").on(t.userId, t.date),
    check(
      "activities_duration_minutes_check",
      sql`${t.durationMinutes} BETWEEN 1 AND 1440`,
    ),
    check("activities_effort_check", sql`${t.effort} BETWEEN 1 AND 10`),
  ],
);

export const bodyArea = pgEnum("body_area", [
  "neck",
  "shoulder",
  "back",
  "hip",
  "knee",
  "ankle",
  "foot",
  "wrist",
  "other",
]);

export const injuries = pgTable(
  "injuries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }),
    bodyArea: bodyArea("body_area").notNull(),
    severity: integer("severity").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    index("injuries_user_start_date_idx").on(t.userId, t.startDate),
    check("injuries_dates_check", sql`${t.endDate} >= ${t.startDate}`),
    check("injuries_severity_check", sql`${t.severity} BETWEEN 1 AND 10`),
  ],
);

export const illnessSeverity = pgEnum("illness_severity", [
  "mild",
  "moderate",
  "severe",
]);

export const illnessSymptom = pgEnum("illness_symptom", [
  "fever",
  "cough",
  "fatigue",
  "headache",
  "sore_throat",
  "shortness_of_breath",
  "other",
]);

export const illnesses = pgTable(
  "illnesses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }), // null while the illness is ongoing
    severity: illnessSeverity("severity").notNull(),
    symptoms: illnessSymptom("symptoms").array().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    index("illnesses_user_start_date_idx").on(t.userId, t.startDate),
    check("illnesses_dates_check", sql`${t.endDate} >= ${t.startDate}`),
  ],
);

export const travel = pgTable(
  "travel",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }),
    destination: text("destination").notNull(),
    altitudeM: integer("altitude_m"),
    timeZoneShift: integer("time_zone_shift"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    index("travel_user_start_date_idx").on(t.userId, t.startDate),
    check("travel_dates_check", sql`${t.endDate} >= ${t.startDate}`),
  ],
);

export const alcohol = pgTable(
  "alcohol",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    date: date("date", { mode: "string" }).notNull(), // stays 'YYYY-MM-DD'
    drinks: integer("drinks").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    index("alcohol_user_date_idx").on(t.userId, t.date),
    check("alcohol_drinks_check", sql`${t.drinks} BETWEEN 1 AND 50`),
  ],
);

export const dailyCheckins = pgTable(
  "daily_checkins",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    date: date("date", { mode: "string" }).notNull(), // stays 'YYYY-MM-DD'
    sleepMinutes: integer("sleep_minutes").notNull(),
    mood: integer("mood").notNull(),
    energy: integer("energy").notNull(),
    soreness: integer("soreness").notNull(),
    stress: integer("stress").notNull().default(3),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    check(
      "daily_checkins_sleep_minutes_check",
      sql`${t.sleepMinutes} BETWEEN 0 AND 1440`,
    ),
    check("daily_checkins_mood_check", sql`${t.mood} BETWEEN 1 AND 5`),
    check("daily_checkins_energy_check", sql`${t.energy} BETWEEN 1 AND 5`),
    check("daily_checkins_soreness_check", sql`${t.soreness} BETWEEN 1 AND 5`),
    check("daily_checkins_stress_check", sql`${t.stress} BETWEEN 1 AND 5`),
    unique("daily_checkins_user_date_unique").on(t.userId, t.date),
  ],
);

/**
 * One row per account: `id` is the user's Clerk ID and the primary key, so a second row for the
 * same user is impossible. The API saves with an upsert (insert, or update if the row exists).
 * Only app data lives here; the name and email live in Clerk and are read from there.
 */
export const users = pgTable("users", {
  id: text("id").primaryKey(),
  age: integer("age"),
  // `real` so decimals like 172.5 cm and 68.2 kg can be stored.
  heightCm: real("height_cm"),
  weightKg: real("weight_kg"),
  city: text("city"),
  state: text("state"),
  country: text("country"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

/** Who wrote a day's advice wording: the LLM, or the rules (on rest days, or when the LLM failed). */
export const adviceSource = pgEnum("advice_source", ["llm", "rules"]);

/**
 * The wording of each user's advice for each day, so the LLM is asked once per day for each set of
 * inputs rather than on every request. Readiness, factors and training load aren't stored: the
 * rules recompute them on every request. `signalsHash` fingerprints the signals the wording was
 * written from; when they change (something was logged, edited or deleted), the wording is written
 * again.
 */
export const dailyAdvice = pgTable(
  "daily_advice",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    date: date("date", { mode: "string" }).notNull(), // stays 'YYYY-MM-DD'
    signalsHash: text("signals_hash").notNull(),
    source: adviceSource("source").notNull(),
    headline: text("headline").notNull(),
    summary: text("summary").notNull(),
    suggestedSession: text("suggested_session").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [unique("daily_advice_user_date_unique").on(t.userId, t.date)],
);
