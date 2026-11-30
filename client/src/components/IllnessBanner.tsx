import type { Illness } from "@health-tracker/shared";
import { FaceFrownIcon } from "@heroicons/react/24/outline";
import { toast } from "@heroui/react";
import { useIllnessesMutations } from "@/queries/useIllnessesMutations";
import { Alert } from "@/ui/Alert";
import { Button } from "@/ui/Button";
import { capitalize, dayNumber, today } from "@/utils/utils";

type IllnessBannerProps = {
  illness: Illness;
};

/** Banner for an illness that's still going, with a button to mark it over today. */
export function IllnessBanner({ illness }: IllnessBannerProps) {
  const { updateIllness } = useIllnessesMutations();
  // Same rule as the advice: fever or chest symptoms mean rest.

  const handleMarkHealed = async () => {
    try {
      // The end date is the day it was over, so from today it no longer affects the advice.
      await updateIllness.mutateAsync({
        id: illness.id,
        patch: { endDate: today() },
      });
      toast.success("Illness marked over");
    } catch {
      toast.danger("Couldn't mark the illness over");
    }
  };

  return (
    <Alert
      status="warning"
      icon={<FaceFrownIcon />}
      title={`Illness · ${capitalize(illness.severity)} · day ${dayNumber(illness.startDate)}`}
      description="Today's advice is lighter until you're better."
      actions={
        <Button
          onPress={handleMarkHealed}
          isDisabled={updateIllness.isPending}
          isLoading={updateIllness.isPending}
        >
          Mark healed
        </Button>
      }
    />
  );
}
