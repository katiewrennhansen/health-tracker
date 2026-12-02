import { format } from "date-fns";

type PageHeaderProps = {
  title: string;
  displayDate?: boolean;
  description?: string;
};

/** The header at the top of each page: an optional date line, the title and optional helper text. */
export function PageHeader({
  title,
  displayDate,
  description,
}: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-1">
      {displayDate && (
        <p className="text-xs font-medium tracking-wide text-muted uppercase">
          {format(new Date(), "EEEE, MMMM d")}
        </p>
      )}
      <h1 className="text-3xl font-semibold">{title}</h1>
      {description && <p className="text-muted">{description}</p>}
    </header>
  );
}
