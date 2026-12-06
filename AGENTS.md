# AGENTS.md

Guidance for AI coding agents working in this repo. Read this before making changes.

## Project

A web app with two logs (activities and life events: alcohol, elevation, illness) and a "Today" screen that says how hard to train and why.

- Full scope, architecture and ticket plan: [Notion project scope](https://app.notion.com/p/Project-scope-workout-tracker-with-context-aware-AI-advice-41a2e6dc989181aca788d39334f59ac9)
- Work is organised as tickets (F-1, W-2, R-4, ...). Work on one ticket at a time, and meet its "Done when" criterion before calling it done.

## Environment

- Node 22 via nvm (pinned in `.nvmrc`). If `node -v` is older, run `nvm use` before any npm command.
- npm workspaces only. Do not add pnpm, yarn or Turborepo without asking.
- TypeScript is pinned to 6.0.x because typescript-eslint does not support TypeScript 7 yet. Do not upgrade it until typescript-eslint does.

## Commands (run from the repo root)

| Command                        | What it does                                                                                                                             |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `npm install`                  | Install all workspaces                                                                                                                   |
| `npm run dev`                  | API server on http://localhost:3001 and client (Vite) on http://localhost:5173, both reloading on save                                   |
| `npm run build`                | `tsc -b` (type-checks and builds shared, server, client), then `vite build` for the client                                               |
| `npm run typecheck`            | Type-check everything without emitting                                                                                                   |
| `npm run clean`                | Remove build output                                                                                                                      |
| `npm run db:start` / `db:stop` | Start or stop this project's own Postgres (data in `.postgres-data/`, port 5433)                                                         |
| `npm run db:generate`          | Generate a migration from `server/src/db/schema.ts`                                                                                      |
| `npm run db:migrate`           | Apply pending migrations                                                                                                                 |
| `npm run lint`                 | ESLint with type-aware typescript-eslint rules                                                                                           |
| `npm run lint:fix`             | Auto-fix what ESLint can                                                                                                                 |
| `npm test`                     | Run the client and server tests once (Vitest); `npm run test:watch -w <workspace>` re-runs on save. Server tests need `npm run db:start` |
| `npm run format`               | Format everything with Prettier (`format:check` only reports)                                                                            |

Run `npm run format`, `npm run lint`, `npm run build` and `npm test` before reporting a change as finished. CI (`.github/workflows/ci.yml`) runs the same checks on every push and pull request. Fix lint errors rather than disabling rules; if a disable is truly needed, use a single-line `eslint-disable-next-line` with a reason.

## Layout

- `shared/`: Zod schemas and inferred types (Activity, LifeEvent, Advice, Signals). The single source of truth for data shapes.
- `server/`: Node + Express API, Drizzle + PostgreSQL (`pg` driver), Clerk auth, LLM call.
- `client/`: Vite + React + Tailwind (class names combined with `clsx`) + HeroUI, React Router for routes, TanStack Query for all fetching.

Packages import shared code as `@health-tracker/shared`. Never import across packages with relative paths.

Inside the client, import from `client/src` with the `@/` alias (`@/components/ActivityForm`). Use `./` only for files in the same folder; ESLint rejects `../` imports. The alias is defined in both `client/tsconfig.app.json` (`paths`) and `client/vite.config.ts` (`resolve.alias`); change both together.

## Rules

- **Types come from Zod.** Define the schema in `shared`, derive the type with `z.infer`. Do not hand-write duplicate interfaces.
- **Validate at the boundary.** Every request body on the server is parsed with the shared Zod schema; invalid bodies return 400 with field errors.
- **Every query is scoped to the user.** Tables store the Clerk user ID as `userId`, and every read and write filters by the signed-in user.
- **The LLM only writes advice.** Signals and readiness are computed by pure, unit-tested TypeScript functions. The LLM call runs on the server only, its output is validated with Zod, and the API key never reaches the client.
- **Hard rules win.** Fever or chest symptoms always means "rest", whatever the model says. Keep a rules-only fallback when the LLM call fails.
- **Health-adjacent wording.** Keep advice conservative and keep the "not medical advice" note on the Today screen.
- **HeroUI is v3.** It needs no provider, uses compound components (`Card.Header`, `Select.Item`) and React Aria events (`onPress`, not `onClick`). Its styles come from `@import "@heroui/styles"` in `client/src/index.css`. Check the installed types rather than v2 docs or examples.
- **Shared in dev.** `shared/package.json` has a `development` export pointing at `src/index.ts`. Vite uses it automatically and the server's dev script passes `--conditions=development`, so neither needs `shared` built. Type-checking and production builds use the built `dist`.
- **Server and shared run as TypeScript under Node.** Node 22 strips types itself (no tsx/ts-node). So in `server` and `shared`: write relative imports with a `.ts` extension (`./app.ts`; `tsc` rewrites them to `.js`), and use only erasable syntax (no `enum`, `namespace` or constructor parameter properties; `erasableSyntaxOnly` enforces this).
- **Database changes go through migrations.** Edit `server/src/db/schema.ts`, run `npm run db:generate`, review the SQL in `server/drizzle/`, then `npm run db:migrate`. Commit the generated files; never edit an applied migration or change the database by hand. npm swallows extra flags on root scripts, so for drizzle-kit options run `npx drizzle-kit ...` inside `server/`.
- **Database connection.** Use the `db` from `server/src/db/client.ts`; don't create other pools. It falls back to the local dev database when `DATABASE_URL` is unset.
- **Server auth.** Everything under `/api` goes through `clerkMiddleware()` and `requireSignedIn` (`server/src/middleware/auth.ts`) and returns 401 without a Clerk session; `/health` is public. After auth, `apiRateLimit` (`server/src/middleware/rate-limit.ts`) caps each user at 300 requests per 15 minutes; give expensive routes (like the LLM advice call) their own stricter limiter. In handlers, get the user with `signedInUserId(req)` and filter every query by it; never trust a user ID from the body, query string or headers. The server reads `CLERK_SECRET_KEY` and `CLERK_PUBLISHABLE_KEY` from `server/.env` (template: `server/.env.example`). Client fetches send `Authorization: Bearer <useAuth().getToken()>`, and user-specific query keys include the Clerk `userId`.
- **Account and Clerk.** The Account page (`/user`) is the only place to manage the account; don't open Clerk's `<UserProfile />`. Clerk is the only store for the name and email: read them in the browser from Clerk's `useUser` (from `@clerk/react`; our profile query is also called `useUser`, so import Clerk's as `useClerkUser`), and save the name with Clerk's `user.update`. The email changes only through Clerk's verified email-code flow. Our `users` table holds only app data (age, height, weight, location); never store or accept a name, email or password in our API. Sensitive actions (changing email or password, deleting the account) use Clerk's `useReverification` on the client, and server routes for them also check `requireRecentVerification` (`server/src/middleware/auth.ts`). Deleting the account removes our data first (`deleteAllUserData`), then the Clerk user. The public, signature-checked `POST /api/webhooks/clerk` (`server/src/api/webhooks.ts`, secret in `CLERK_WEBHOOK_SIGNING_SECRET`) deletes a user's data when Clerk reports `user.deleted`; keep its handling idempotent.
- **Server errors.** Throw or reject from handlers and let `server/src/middleware/error-handler.ts` respond. Express 5 forwards async errors itself, so no try/catch-and-next boilerplate. Unexpected errors return a generic 500; never send stack traces or internal messages to the client.
- **Client routes and auth.** Routes live in `client/src/router.tsx` (React Router 8, `createBrowserRouter`; import from `react-router`, and `RouterProvider` from `react-router/dom`). New app pages go under the `RequireSignedIn` layout route, which sends signed-out users to the landing page (`/`); the landing page and sign-up/sign-in sit under `RequireSignedOut`, which sends signed-in users to the dashboard (`/dashboard`, the Today page) (both in `components/layout/RouteGuards.tsx`, using Clerk's `useAuth()`). Sign-in and sign-up are our own forms (`features/Authentication/`, under `AuthLayout` with the Kinevo navbar), not Clerk's prebuilt components: they use Clerk's custom-flow API (`useSignIn`/`useSignUp` from `@clerk/react`: `signIn.password`, `signUp.password`, email-code verification, `sso({ strategy: "oauth_google" })` returning through `/sso-callback`, then `finalize({ navigate: goToAppAfterSignIn(navigate) })`). Show Clerk's errors with `showClerkFormErrors` (field errors under the field, the rest as toasts). There is no full-page loading screen: guards render nothing until Clerk has loaded, and actions show loading on the control that started them. Clerk reads its key from `VITE_CLERK_PUBLISHABLE_KEY` in `client/.env` (template: `client/.env.example`). When adding an environment variable, add it to the matching `.env.example` too.
- **One component per file.** Each React component lives in its own file named after it (`components/AccountMenu.tsx` exports `AccountMenu`), including small helpers used by only one parent. Hooks go in `client/src/hooks/` (or `client/src/queries/` for TanStack Query hooks), one per file.
- **Functions are arrow consts; components are function declarations.** Write every non-component function (utilities, hooks, server handlers and queries) as `const name = (...) => { ... }`, exported as `export const`. React components stay `export function ComponentName(...)`. Arrow consts aren't hoisted, so define them before any code that calls them while the module loads. In `.tsx` files, write generic arrows as `<T,>(...) =>` so they aren't read as JSX.
- **Props get a named type above the component.** Declare them as `type <Component>Props = { ... }` directly above the component and use it in the signature (`export function SidebarContent({ isExpanded, onToggle }: SidebarContentProps)`). Use `type`, not `interface`, and don't write the props type inline in the parameter list.
- **Tests.** Client tests use Vitest and React Testing Library, live next to the file they test as `Name.test.tsx`, and import `describe`/`it`/`expect`/`vi` from `vitest` (no globals). Query the way a user would (`getByRole`, `getByLabelText`, `getByText`) and drive interactions with `@testing-library/user-event`. Shared setup (jest-dom matchers, cleanup) is in `client/src/test/setup.ts`. Query hooks are tested with `vi.mock` stand-ins for `@/queries/useApi` and `@clerk/react` and the helpers in `client/src/test/queryHooks.tsx`: `renderQueryHook` (fresh cache, spy on invalidation) and the shared cases `describeListQuery`, `describeCrudMutations` and `describePaginatedWrapper`.
- **Server db tests.** Tests for `server/src/db/` run against a real Postgres database, `health_tracker_test` on the local server (override with `TEST_DATABASE_URL`, whose database name must end in `_test`). `server/src/test/global-setup.ts` drops, recreates and migrates it at the start of every run. Give each test its own user with `newUserId()` (`server/src/test/new-user-id.ts`) instead of clearing tables, so test files can run in parallel.
- **Import ui components together from `@/ui`.** Outside `client/src/ui`, import every ui component in one statement from the folder's index: `import { Card, Table, RatingChip } from "@/ui";`, never `@/ui/Card`. ESLint enforces this. Inside `client/src/ui` (components and their tests), import a sibling from its own file with `./` (e.g. `import { Button } from "./Button";`), since importing the folder's own index can create circular imports. Every ui component uses a named export and is listed in `client/src/ui/index.ts`. `client/src/ui/form/` holds react-hook-form versions of the inputs (`FormTextField`, `FormNumberField`, `FormDatePickerField`, `FormChoiceField`, `FormCheckboxField`, `FormScaleField`, `FormRatingField`, `FormWhenField`, `FormMultiSelectField`). In forms, use these instead of writing a `Controller`: pass `control` and `name` plus the input's own props, and they handle the value, changes, blur and error message. Keep a plain `Controller` only for a field that combines several inputs (e.g. duration's quick picks plus a number box). They import the input they wrap with `../` (e.g. `../NumberField`), which ESLint allows only in that folder. Test them with `renderWithForm` from `client/src/test/renderWithForm.tsx`.
- **Conditional class names use `clsx`.** Combine Tailwind classes with `clsx("base classes", isActive && "bg-accent-soft", isExpanded ? "w-64" : "w-18")`, not template strings with `${...}`. Plain static class names stay as a string.
- **Client data flow.** All fetching goes through TanStack Query hooks. Any activity or event mutation invalidates the advice query.
- **Client errors.** A failed load must never look like empty data: show a short "Unable to load …" message where the data would be (in a table, pass `error` and `errorMessage` to `Table` so the message shows inside the card in place of the rows; in a card, in place of its content). Treat a list as failed only when it has no data (`error && data === undefined`, or `usePaginatedList`'s `error`), so a failed background refresh keeps what's shown. Failed saves and deletes show a `toast.danger`. Pages that crash while rendering fall back to `features/Errors/RouteError` (the routes' `errorElement`), and unknown addresses show `features/Errors/NotFound`.
- TypeScript is strict; do not use `any` or `@ts-ignore` to get past errors.
- Reference patterns that exist in the codebase already for future architechture. If you are going to implement a new pattern always consult the documentation and confirm with developer.
- Always consult Typescript, Tanstack Query, Hero UI, Tailwind, React, Express, Drizzle and SQL best practices and docs before making large changes.

## UI design

When adding or changing front-end components, follow the rough design in [docs/design/basic-ui.pdf](docs/design/basic-ui.pdf). It has one page each for Today, Check-in, Log (workout and event) and History. Treat it as a guide to layout and style, not a pixel-perfect spec, and build it from HeroUI components and theme tokens (`bg-surface`, `text-muted`, `bg-accent-soft`, ...) rather than hard-coded colours. Where the design and a ticket or the shared schemas disagree (field names, options), the ticket and schemas win; ask if unsure. In short:

- **Shell.** Left sidebar (`components/Sidebar.tsx`) on a light grey page background. Each page starts with a small muted line (usually today's date, e.g. "Thursday, November 19"), then a large bold title, with page actions on the right of the title.
- **Cards.** Content sits in white rounded cards with a thin border and generous padding, each with a bold title. Pages use a wide main card on the left and a narrower side card on the right (for example the form, then "Past week" or "Recent workouts"), stacking to one column on phones.
- **Buttons.** Save buttons are accent blue ("Save workout", "Save check-in") with an outlined "Cancel" beside them, bottom right of the form under a separator. Header actions are black (primary) and outlined (secondary). Inline actions ("Edit", "See all", "Mark healed") are text links.
- **Choices.** Pick-one options are segmented buttons or pills with the selected one filled black (1–5 ratings, workout type, severity, History filters). Larger options with an icon and a description are selectable cards (event type). Use a slider for effort, showing the value and its label ("7 / 10 · Hard").
- **Status colours.** Accent blue marks the current or selected item. Warm orange (`warning-soft`) marks active injuries or illnesses and rest warnings. Kinds in tables are small soft chips (Workout, Check-in, Alcohol, Injury, ...).
- **Text.** Labels in sentence case, short muted helper text under controls and cards (for example "Load = duration × effort for each session."), and the "not medical advice" note on Today.
- use hero ui toast for disaplaying error and success messages after form submission on the front end

## Working style

- Keep changes scoped to the ticket. Do not scaffold later tickets early.
- Ask before adding a dependency that is not in the planned stack above.
- Do not commit, push or deploy unless asked.

<!-- HEROUI-NATIVE-AGENTS-MD-START -->

[HeroUI Native Docs Index]|root: ./.heroui-docs/native|STOP. What you remember about HeroUI Native is WRONG for this project. Always search docs and read before any task.|If docs missing, run this command first: heroui agents-md --native --output AGENTS.md|components/(buttons):{button.mdx,close-button.mdx,link-button.mdx}|components/(collections):{menu.mdx,tag-group.mdx}|components/(controls):{slider.mdx,switch.mdx}|components/(data-display):{chip.mdx}|components/(feedback):{alert.mdx,skeleton-group.mdx,skeleton.mdx,spinner.mdx}|components/(forms):{checkbox.mdx,control-field.mdx,description.mdx,field-error.mdx,input-group.mdx,input-otp.mdx,input.mdx,label.mdx,radio-group.mdx,search-field.mdx,select.mdx,text-area.mdx,text-field.mdx}|components/(layout):{card.mdx,separator.mdx,surface.mdx}|components/(media):{avatar.mdx}|components/(navigation):{accordion.mdx,list-group.mdx,tabs.mdx}|components/(overlays):{bottom-sheet.mdx,dialog.mdx,popover.mdx,toast.mdx}|components/(typography):{text.mdx}|components/(utilities):{pressable-feedback.mdx,scroll-shadow.mdx}|getting-started/(handbook):{animation.mdx,colors.mdx,composition.mdx,portal.mdx,provider.mdx,styling.mdx,theming.mdx}|getting-started/(overview):{design-principles.mdx,quick-start.mdx}|getting-started/(ui-for-agents):{agent-skills.mdx,agents-md.mdx,design-md.mdx,llms-txt.mdx,mcp-server.mdx}|releases:{beta-10.mdx,beta-11.mdx,beta-12.mdx,beta-13.mdx,cli-v1-0-0.mdx,rc-1.mdx,rc-2.mdx,rc-3.mdx,rc-4.mdx,v1-0-0.mdx,v1-0-1.mdx,v1-0-10.mdx,v1-0-11.mdx,v1-0-2.mdx,v1-0-3.mdx,v1-0-4.mdx,v1-0-5.mdx,v1-0-6.mdx,v1-0-7.mdx,v1-0-8.mdx,v1-0-9.mdx}
<!-- HEROUI-NATIVE-AGENTS-MD-END -->
