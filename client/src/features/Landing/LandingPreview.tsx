import { ReadinessGauge } from "@/features/Today/ReadinessGauge";
import { Card } from "@/ui";

const sampleReasons = [
  "You slept 6 h, about an hour under your usual",
  "You had 3 drinks last night",
];

/** A sample of the Today screen's advice, so visitors can see what they'd get. */
export function LandingPreview() {
  return (
    <Card className="h-full" title="Today">
      <div className="flex flex-col gap-4">
        <ReadinessGauge readiness="easy" />
        <div className="flex flex-col gap-1">
          <p className="text-xl font-bold">Keep it light today</p>
          <ul className="list-disc pl-5 text-sm text-muted">
            {sampleReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-1 rounded-sm bg-accent-soft p-3">
          <p className="text-xs font-semibold text-muted">Suggested session</p>
          <p className="font-medium">
            30 min easy ride or walk, effort 3 out of 10
          </p>
        </div>
      </div>
    </Card>
  );
}
