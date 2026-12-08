import clsx from "clsx";
import { ReadinessGauge } from "@/features/Today/ReadinessGauge";
import { Card, SectionLabel } from "@/ui";
import type { Advice } from "@health-tracker/shared";

type ReadinessCardProps = {
  assessment: Advice;
};

/** Today's recommendation: readiness gauge, headline, the reasons for it and a session to do. */
export function ReadinessCard({ assessment }: ReadinessCardProps) {
  const { readiness, headline, summary, suggestedSession, hasCheckedInToday } =
    assessment;

  return (
    <Card className="h-full">
      <div className="flex flex-1 flex-col justify-between gap-2">
        <div className="flex flex-col gap-4">
          <ReadinessGauge readiness={readiness} />
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl font-bold">{headline}</h2>
            <p className="text-muted">{summary}</p>
            <div
              className={clsx(
                "mt-2 flex flex-col gap-1 rounded-sm p-3",
                readiness === "rest" ? "bg-warning-soft" : "bg-accent-soft",
              )}
            >
              <SectionLabel as="h3">Suggested session</SectionLabel>
              <p className="text-sm">{suggestedSession}</p>
            </div>
            <p className="text-xs text-muted">
              {hasCheckedInToday
                ? "Includes this morning's check-in."
                : "Do this morning's check-in to include sleep and soreness."}
            </p>
          </div>
        </div>

        <p className="text-xs text-muted">
          Training guidance only, not medical advice. If you feel unwell, talk
          to a doctor.
        </p>
      </div>
    </Card>
  );
}
