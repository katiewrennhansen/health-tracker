import { GoogleIcon } from "@/features/Authentication/GoogleIcon";
import { Button } from "@/ui";

type GoogleButtonProps = {
  onPress: () => void;
  isDisabled?: boolean;
};

/** "Continue with Google", followed by an "or" divider above the email form. */
export function GoogleButton({ onPress, isDisabled }: GoogleButtonProps) {
  return (
    <div className="flex flex-col gap-4">
      <Button
        variant="outline"
        className="w-full"
        icon={<GoogleIcon />}
        onPress={onPress}
        isDisabled={isDisabled}
      >
        Continue with Google
      </Button>
      <div className="flex items-center gap-3 text-sm text-muted">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
    </div>
  );
}
