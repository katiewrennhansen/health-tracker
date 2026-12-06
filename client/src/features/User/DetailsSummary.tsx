import type { User } from "@health-tracker/shared";
import clsx from "clsx";

type DetailsSummaryProps = {
  /** The saved profile, or null if the user hasn't saved one yet. */
  user: User | null;
  /** The user's name, from Clerk. */
  name: { firstName: string; lastName: string };
};

/** A saved value, or null to show "Not set". Numbers get their unit. */
const shown = (value: string | number | null, unit = "") =>
  value === null || value === "" ? null : `${value}${unit}`;

/** Muted for "Not set", bold for a saved value. */
const valueClass = (value: string | null) =>
  clsx(value === null ? "text-muted" : "font-medium");

/**
 * The saved name and profile, read-only, in the same rows as the form: name, then age, height and
 * weight, then location.
 */
export function DetailsSummary({ user, name }: DetailsSummaryProps) {
  const firstName = shown(name.firstName);
  const lastName = shown(name.lastName);
  const age = shown(user?.age ?? null);
  const height = shown(user?.heightCm ?? null, " cm");
  const weight = shown(user?.weightKg ?? null, " kg");
  const city = shown(user?.city ?? null);
  const state = shown(user?.state ?? null);
  const country = shown(user?.country ?? null);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="flex flex-1 flex-col gap-1">
          <p className="text-sm text-muted">First name</p>
          <p className={valueClass(firstName)}>{firstName ?? "Not set"}</p>
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <p className="text-sm text-muted">Last name</p>
          <p className={valueClass(lastName)}>{lastName ?? "Not set"}</p>
        </div>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:gap-6">
        <div className="flex flex-1 flex-col gap-1">
          <p className="text-sm text-muted">Age</p>
          <p className={valueClass(age)}>{age ?? "Not set"}</p>
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <p className="text-sm text-muted">Height</p>
          <p className={valueClass(height)}>{height ?? "Not set"}</p>
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <p className="text-sm text-muted">Weight</p>
          <p className={valueClass(weight)}>{weight ?? "Not set"}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="flex flex-1 flex-col gap-1">
          <p className="text-sm text-muted">City</p>
          <p className={valueClass(city)}>{city ?? "Not set"}</p>
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <p className="text-sm text-muted">State</p>
          <p className={valueClass(state)}>{state ?? "Not set"}</p>
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <p className="text-sm text-muted">Country</p>
          <p className={valueClass(country)}>{country ?? "Not set"}</p>
        </div>
      </div>
    </div>
  );
}
