import {
  BeakerIcon,
  ChartBarIcon,
  FaceFrownIcon,
  FireIcon,
  GlobeAltIcon,
  MoonIcon,
  PlusCircleIcon,
  SignalIcon,
} from "@heroicons/react/24/outline";
import { Chip } from "@heroui/react";
import type { ComponentType, SVGProps } from "react";
import { Card } from "@/ui/Card";
import type { Factor, FactorEffect, FactorKey } from "@health-tracker/shared";

const factorIcons: Record<FactorKey, ComponentType<SVGProps<SVGSVGElement>>> = {
  trainingLoad: ChartBarIcon,
  sleep: MoonIcon,
  alcohol: BeakerIcon,
  illness: FaceFrownIcon,
  injury: PlusCircleIcon,
  soreness: FireIcon,
  stress: SignalIcon,
  travel: GlobeAltIcon,
};

const effectChips: Record<
  FactorEffect,
  { label: string; color: "danger" | "warning" | "default" }
> = {
  rest: { label: "Rest", color: "danger" },
  limits: { label: "Limits", color: "warning" },
  normal: { label: "Normal", color: "default" },
  none: { label: "No effect", color: "default" },
};

type FactorsCardProps = {
  factors: readonly Factor[];
};

/** "What's behind it": each factor, compared with the usual, and how it affects today. */
export function FactorsCard({ factors }: FactorsCardProps) {
  return (
    <Card className="h-full">
      <div className="flex flex-col gap-4">
        <div>
          <h2 className="text-xs font-medium tracking-wide text-muted uppercase">
            What's behind it
          </h2>
          <p className="text-sm text-muted">
            Each factor compared with your usual
          </p>
        </div>
        <ul className="flex flex-col divide-y divide-separator border-t border-separator">
          {factors.map((factor) => {
            const Icon = factorIcons[factor.key];
            const chip = effectChips[factor.effect];
            return (
              <li key={factor.key} className="flex items-center gap-3 py-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-default">
                  <Icon className="size-4" aria-hidden />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-semibold">{factor.label}</span>
                  <span className="text-xs text-muted">{factor.detail}</span>
                </div>
                <Chip variant="soft" color={chip.color} size="sm">
                  <Chip.Label>{chip.label}</Chip.Label>
                </Chip>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}
