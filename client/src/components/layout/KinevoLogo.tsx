import { PulseIcon } from "@/components/layout/PulseIcon";

type KinevoLogoProps = {
  /** Show the "Kinevo" name next to the mark (off in the collapsed sidebar). */
  showName?: boolean;
};

/** The Kinevo mark (a pulse line in an accent square) and, optionally, the name. */
export function KinevoLogo({ showName = true }: KinevoLogoProps) {
  return (
    <>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-sm bg-accent text-accent-foreground">
        <PulseIcon />
      </span>
      {showName && (
        <span className="text-lg leading-tight font-semibold">Kinevo</span>
      )}
    </>
  );
}
