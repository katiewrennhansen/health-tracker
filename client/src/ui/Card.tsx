import { Card as HeroCard } from "@heroui/react";
import clsx from "clsx";

type CardProps = {
  children: React.ReactNode;
  title?: string;
  cardProps?: React.ComponentProps<typeof HeroCard>;
  className?: string;
  /** Classes for the content area under the title, e.g. "min-h-0" so it can shrink and scroll. */
  contentClassName?: string;
};

export function Card({
  children,
  title,
  cardProps,
  className,
  contentClassName,
}: CardProps) {
  return (
    <HeroCard className={clsx("rounded-sm", className)} {...cardProps}>
      {title && (
        <HeroCard.Header>
          <HeroCard.Title>{title}</HeroCard.Title>
        </HeroCard.Header>
      )}
      <HeroCard.Content className={contentClassName}>
        {children}
      </HeroCard.Content>
    </HeroCard>
  );
}
