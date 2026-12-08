import clsx from "clsx";
import type { ReactNode } from "react";

type SectionLabelProps = {
  children: ReactNode;
  /**
   * The element to render: `h2` for a card's title (so it's a heading to assistive tech), `p` or
   * `span` for other labels such as the date line. Defaults to `p`.
   */
  as?: "h2" | "h3" | "p" | "span";
  className?: string;
};

/** The small, muted, uppercase label used for card titles, the date line and entry titles. */
export function SectionLabel({
  children,
  as: Tag = "p",
  className,
}: SectionLabelProps) {
  return (
    <Tag
      className={clsx(
        "text-xs font-medium tracking-wide text-muted uppercase",
        className,
      )}
    >
      {children}
    </Tag>
  );
}
