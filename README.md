# Health Tracker

A training tracker that tells you how hard to train today, and why.

You log your workouts, a short morning check-in, and the things that affect recovery: alcohol, illness, injuries and travel. The **Today** screen turns those logs into a readiness level (rest, easy, moderate or go) and lists each factor behind it.

> **Status:** the logging, history, check-ins, account page and rules-based readiness are built. LLM-written advice, deployment and polish are still to come. See [Roadmap](#roadmap).

## How the advice works

Readiness is worked out by plain, testable TypeScript in `shared/src/readiness/`, on the server:

1. **Each factor is compared with your usual** and marked as **Rest**, **Limits** or **No effect**:

   | Factor           | Limits readiness when                                                                                                                     |
   | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
   | Training load    | This week's load (duration × effort) is more than 1.3× the weekly average of the 4 weeks before                                           |
   | Sleep            | Last night was under 8 hours                                                                                                              |
   | Alcohol          | 3 or more drinks last night                                                                                                               |
   | Illness          | You're ill (fever, cough or shortness of breath, or a severe illness, means **Rest**)                                                     |
   | Injury           | An injury is still healing                                                                                                                |
   | Soreness, stress | Today's rating is a point or more above your usual (4+ out of 5 until there's a baseline)                                                 |
   | Travel           | You're at 1,000 m or higher, or adjusting to a time zone change of 3+ hours (about 1 day per hour travelling east, ½ day travelling west) |

2. **Hard rules win.** Any "Rest" factor means a rest day, whatever else says.
3. **Readiness** starts at Go and drops one level for each limiting factor, never below Easy.

Each threshold in `factors.ts` has a comment with the sport-science reasoning behind it and how strong the evidence is. The planned next step is an LLM that writes the wording from these factors, on the server only, with its output validated and this rules-only result as the fallback.

This is training guidance, not medical advice.

## Features

- **Sign up and sign in** with Clerk.
- **Today:** readiness gauge, headline and reasons; the factors card; a 7-day training-load chart; banners for active injuries and illnesses with **Mark healed**; and a reminder to do the morning check-in.
- **Check-in:** a daily check-in of sleep, soreness, mood, energy and stress (one per day), a past-week table, and editing.
- **Log:** forms for workouts, alcohol, illnesses, injuries and travel.
- **History:** a table for each kind of entry (workouts, alcohol, illness, injury, travel), with edit and delete.
- **Account:** name, age, height and weight.

Not planned for now: wearable integrations, set and rep tracking, GPS elevation, a native mobile app, social features and chat.

## Tech stack

| Area    | Choice                                                                                                            |
| ------- | ----------------------------------------------------------------------------------------------------------------- |
| Client  | Vite, React, React Router, Tailwind, HeroUI v3, TanStack Query, React Hook Form, date-fns                         |
| Server  | Node 22 (runs TypeScript directly), Express 5, Drizzle ORM, PostgreSQL                                            |
| Auth    | Clerk                                                                                                             |
| Shared  | Zod schemas, inferred TypeScript types, and the readiness logic                                                   |
| Testing | Vitest, React Testing Library                                                                                     |
| Tooling | npm workspaces, TypeScript project references, ESLint (type-aware typescript-eslint), Prettier, GitHub Actions CI |

## Project structure

```
health-tracker/
├── shared/src/          Zod schemas and types for every API payload
│   └── readiness/       Training load, factors and readiness (pure functions)
├── server/src/
│   ├── api/             Express routers, one per resource
│   ├── db/              Drizzle schema, queries and the database client
│   └── middleware/      Auth, rate limiting and error handling
├── server/drizzle/      Generated SQL migrations
└── client/src/
    ├── features/        One folder per page (Today, CheckIns, LogEvents, History, User, ...)
    ├── components/      Components shared between pages (modals, banners, layout)
    ├── ui/              Reusable building blocks on top of HeroUI (Button, Card, Table, ...)
    ├── queries/         TanStack Query hooks for every API call
    └── hooks/, utils/   Small helpers
```

The client and server import shared code as `@health-tracker/shared`, so data shapes are defined once and validated on both sides.

## API

Everything under `/api` needs a Clerk session (401 without one) and is rate limited per user. Every query is scoped to the signed-in user; IDs for other users' data return 404.

| Resource            | Routes                                                         |
| ------------------- | -------------------------------------------------------------- |
| `/api/activities`   | `GET`, `POST`, `PATCH /:id`, `DELETE /:id`                     |
| `/api/alcohol`      | `GET`, `POST`, `PATCH /:id`, `DELETE /:id`                     |
| `/api/illnesses`    | `GET`, `POST`, `PATCH /:id`, `DELETE /:id`                     |
| `/api/injuries`     | `GET`, `POST`, `PATCH /:id`, `DELETE /:id`                     |
| `/api/travel`       | `GET`, `POST`, `PATCH /:id`, `DELETE /:id`                     |
| `/api/check-ins`    | `GET`, `POST`, `PATCH /:id` (check-ins can't be deleted)       |
| `/api/users`        | `GET` (your profile, or `null`), `PUT` (creates or updates it) |
| `/api/advice?date=` | `GET` today's readiness, factors and training-load chart data  |
| `/health`           | Public; returns 503 if the database is unreachable             |

A few rules worth knowing:

- **Deleting is a soft delete.** Workouts, alcohol, illnesses, injuries and trips get a `deleted_at` timestamp and are hidden from every query, including readiness.
- **An end date is the day something was over.** An illness or injury with today's end date ("Mark healed") no longer counts today.
- **One profile and one check-in per day,** enforced by the database: the `users` table is keyed by the Clerk user ID, and check-ins are unique per user and date (a second one returns 409).
- **Advice takes your local date** (`?date=YYYY-MM-DD`), because "today" depends on your time zone. Only dates within a day of the server's date are accepted.

## Getting started

Requires Node 22 (a `.nvmrc` is included) and PostgreSQL installed locally (`initdb`, `pg_ctl` and `psql` on your PATH).

```bash
nvm use
npm install
cp client/.env.example client/.env    # add VITE_CLERK_PUBLISHABLE_KEY
cp server/.env.example server/.env    # add CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY
npm run db:start     # first run creates a local Postgres in .postgres-data/ on port 5433
npm run db:migrate
npm run dev
```

The Clerk keys are in the Clerk dashboard under API keys. The server checks its environment at startup and stops with a clear message if anything is missing.

The project runs its own Postgres server on port 5433, so it doesn't clash with another Postgres on the default port. The server connects to `postgres://postgres@localhost:5433/health_tracker` unless `DATABASE_URL` is set.

### Database changes

Edit `server/src/db/schema.ts`, then:

```bash
cd server && npx drizzle-kit generate --name describe_the_change
# review the SQL in server/drizzle/, then from the root:
npm run db:migrate
```

Commit the generated SQL and the `server/drizzle/meta/` files together, and never edit a migration that has already been applied.

### Scripts

Run from the repo root:

| Command               | What it does                                                                                               |
| --------------------- | ---------------------------------------------------------------------------------------------------------- |
| `npm run dev`         | Start the API (http://localhost:3001) and the client (http://localhost:5173) together; both reload on save |
| `npm run build`       | Type-check and build all packages, then bundle the client with Vite                                        |
| `npm run typecheck`   | Type-check everything without writing output                                                               |
| `npm run lint`        | Run ESLint across all packages                                                                             |
| `npm run lint:fix`    | Fix what ESLint can fix automatically                                                                      |
| `npm test`            | Run the client tests once (`npm run test:watch -w @health-tracker/client` re-runs on save)                 |
| `npm run format`      | Format all files with Prettier (`npm run format:check` only reports)                                       |
| `npm run clean`       | Remove build output                                                                                        |
| `npm run db:start`    | Start the local Postgres server, creating it and the database on first run                                 |
| `npm run db:stop`     | Stop the local Postgres server                                                                             |
| `npm run db:generate` | Create a migration from changes in `server/src/db/schema.ts`                                               |
| `npm run db:migrate`  | Apply pending migrations                                                                                   |

CI (`.github/workflows/ci.yml`) runs the format check, build, lint and tests on every push and pull request.

## Roadmap

| Week | Epic                          | Status                                                         |
| ---- | ----------------------------- | -------------------------------------------------------------- |
| 1    | Foundation and authentication | Completed                                                      |
| 2    | User logging                  | Completed                                                      |
| 2    | Activity logging              | Completed                                                      |
| 3    | Event logging                 | Completed                                                      |
| 4    | Rules engine                  | Completed (unit tests for `shared/src/readiness` still to add) |
| 5    | AI advice and Today screen    | In progress: Today screen built, LLM advice not started        |
| 6    | Polish and deploy             | Not started                                                    |

## Contributing

Guidance for AI coding agents, and the conventions the code follows, is in [AGENTS.md](AGENTS.md).
