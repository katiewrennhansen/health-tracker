import { ChevronRightIcon, MoonIcon } from "@heroicons/react/24/outline";
import { Alert } from "@/ui/Alert";
import { Button } from "@/ui/Button";

type CheckInBannerProps = {
  onStartCheckIn: () => void;
};

/** Prompt to do the morning check-in. "Later" isn't wired up yet. */
export function CheckInBanner({ onStartCheckIn }: CheckInBannerProps) {
  return (
    <Alert
      status="accent"
      icon={
        <span className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-default">
          <MoonIcon className="size-4" aria-hidden />
        </span>
      }
      title="Morning check-in"
      description="Sleep, soreness, stress and energy. About 20 seconds, and it finishes today's advice."
      actions={
        <>
          <Button variant="ghost">Later</Button>
          <Button onPress={onStartCheckIn}>
            Start check-in
            <ChevronRightIcon className="size-4" aria-hidden />
          </Button>
        </>
      }
    />
  );
}
