import { ReadinessGauge } from "@/features/Today/ReadinessGauge";
import { Card } from "@/ui/Card";
import type { Advice } from "@health-tracker/shared";

type ReadinessCardProps = {
  assessment: Advice;
};

/** Today's recommendation: readiness gauge, headline and the reasons for it. */
export function ReadinessCard({ assessment }: ReadinessCardProps) {
  const { readiness, headline, summary, hasCheckedInToday } = assessment;

  return (
    <Card className="h-full">
      <div className="flex flex-1 flex-col justify-between gap-6">
        <div className="flex flex-col">
          <ReadinessGauge readiness={readiness} />
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl font-bold">{headline}</h2>
            <p className="text-muted">{summary}</p>
            <p className="text-xs text-muted">
              {hasCheckedInToday
                ? "Includes this morning's check-in."
                : "Do this morning's check-in to include sleep, soreness and stress."}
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
