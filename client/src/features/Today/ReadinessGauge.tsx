import { type Readiness, readinessSchema } from "@health-tracker/shared";
import clsx from "clsx";

/** Readiness levels, lowest to highest. */
const readinessLevels = readinessSchema.options;

/** Colour of each level's arc segment, lowest to highest. */
const segmentColors: Record<Readiness, string> = {
  rest: "stroke-danger",
  easy: "stroke-warning",
  moderate: "stroke-accent",
  go: "stroke-success",
};

const size = 180;
const center = size / 2;
const radius = 76;
/** The arc runs clockwise from lower left (150°) over the top to lower right (390°). */
const startAngle = 150;
const sweep = 240;
const gapDegrees = 6;

const pointAt = (degrees: number) => {
  const radians = (degrees * Math.PI) / 180;
  return {
    x: center + radius * Math.cos(radians),
    y: center + radius * Math.sin(radians),
  };
};

/** SVG path for the arc between two angles (each segment is well under 180°). */
const arcPath = (from: number, to: number) => {
  const start = pointAt(from);
  const end = pointAt(to);
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 0 1 ${end.x} ${end.y}`;
};

type ReadinessGaugeProps = {
  readiness: Readiness;
};

/**
 * Four-segment arc (rest → go) filled up to today's level, with the level in the middle. The
 * visible text carries the meaning; the arc is decoration for screen readers.
 */
export function ReadinessGauge({ readiness }: ReadinessGaugeProps) {
  const levelIndex = readinessLevels.indexOf(readiness);
  const segmentSweep = sweep / readinessLevels.length;
  const markerAngle =
    startAngle + segmentSweep * (levelIndex + 1) - gapDegrees / 2;
  const marker = pointAt(markerAngle);

  return (
    <div className="relative aspect-square w-full max-w-64 shrink-0">
      <svg viewBox={`0 0 ${size} ${size}`} className="size-full" aria-hidden>
        {readinessLevels.map((level, index) => {
          const from = startAngle + segmentSweep * index + gapDegrees / 2;
          const to = startAngle + segmentSweep * (index + 1) - gapDegrees / 2;
          return (
            <path
              key={level}
              d={arcPath(from, to)}
              fill="none"
              strokeWidth={10}
              strokeLinecap="round"
              className={
                index <= levelIndex ? segmentColors[level] : "stroke-default"
              }
            />
          );
        })}
        <circle
          cx={marker.x}
          cy={marker.y}
          r={8}
          strokeWidth={4}
          className={clsx("fill-surface", segmentColors[readiness])}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-sm font-medium tracking-wide text-muted uppercase">
          Readiness
        </span>
        <span className="text-4xl font-bold capitalize">{readiness}</span>
        <span className="text-sm text-muted">
          {levelIndex + 1} of {readinessLevels.length}
        </span>
      </div>
    </div>
  );
}
