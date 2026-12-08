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
const strokeWidth = 10;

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

/**
 * Height of the drawing: just below the arc's two ends (its lowest points, with their round caps),
 * rather than the full square, so there's no empty band under the gauge.
 */
const height = Math.ceil(pointAt(startAngle).y + strokeWidth / 2 + 2);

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
    <div className="relative w-full max-w-64 shrink-0">
      <svg viewBox={`0 0 ${size} ${height}`} className="w-full" aria-hidden>
        {readinessLevels.map((level, index) => {
          const from = startAngle + segmentSweep * index + gapDegrees / 2;
          const to = startAngle + segmentSweep * (index + 1) - gapDegrees / 2;
          return (
            <path
              key={level}
              d={arcPath(from, to)}
              fill="none"
              strokeWidth={strokeWidth}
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
      {/* As tall as the full square, so the text stays centred on the arc's centre, not the crop. */}
      <div
        className="absolute inset-x-0 top-0 flex flex-col items-center justify-center"
        style={{ height: `${(size / height) * 100}%` }}
      >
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
