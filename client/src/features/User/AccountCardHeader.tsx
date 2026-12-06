import { Button } from "@/ui";

type AccountCardHeaderProps = {
  title: string;
  /** Opens the card's form. Leave out to hide the Edit button (e.g. while the form is open). */
  onEdit?: () => void;
};

/** The top of an Account page card: its small title, and an Edit button on the right. */
export function AccountCardHeader({ title, onEdit }: AccountCardHeaderProps) {
  return (
    <div className="flex min-h-8 items-center justify-between gap-3">
      <h2 className="text-xs font-medium tracking-wide text-muted uppercase">
        {title}
      </h2>
      {onEdit && (
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Edit ${title.toLowerCase()}`}
          onPress={onEdit}
        >
          Edit
        </Button>
      )}
    </div>
  );
}
