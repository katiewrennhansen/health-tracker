import type { Injury } from "@health-tracker/shared";
import { PlusCircleIcon } from "@heroicons/react/24/outline";
import { toast } from "@heroui/react";
import { useInjuriesMutations } from "@/queries/useInjuriesMutations";
import { Alert } from "@/ui/Alert";
import { Button } from "@/ui/Button";
import { capitalize, dayNumber, today } from "@/utils/utils";

type InjuryBannerProps = {
  injury: Injury;
};

/** Banner for an injury that's still healing, with a button to mark it healed today. */
export function InjuryBanner({ injury }: InjuryBannerProps) {
  const { updateInjury } = useInjuriesMutations();

  const handleMarkHealed = async () => {
    try {
      // The end date is the day it was over, so from today it no longer affects the advice.
      await updateInjury.mutateAsync({
        id: injury.id,
        patch: { endDate: today() },
      });
      toast.success(`${capitalize(injury.bodyArea)} injury marked healed`);
    } catch {
      toast.danger("Couldn't mark the injury healed");
    }
  };

  return (
    <Alert
      status="warning"
      icon={<PlusCircleIcon />}
      title={`${capitalize(injury.bodyArea)} injury · severity ${injury.severity}/10 · day ${dayNumber(injury.startDate)}`}
      description="Today's advice is adjusted until it's healed."
      actions={
        <Button
          onPress={handleMarkHealed}
          isDisabled={updateInjury.isPending}
          isLoading={updateInjury.isPending}
        >
          Mark healed
        </Button>
      }
    />
  );
}
