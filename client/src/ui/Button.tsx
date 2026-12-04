import { Button as HeroButton, Spinner } from "@heroui/react";
import clsx from "clsx";

type ButtonProps = Omit<
  React.ComponentProps<typeof HeroButton>,
  "className"
> & {
  children: React.ReactNode;
  isLoading?: boolean;
  icon?: React.ReactNode;
  /** Extra classes, added to the button's own (e.g. "w-full"). */
  className?: string;
};

export function Button({
  isLoading,
  children,
  icon,
  className,
  ...buttonProps
}: ButtonProps) {
  return (
    <HeroButton {...buttonProps} className={clsx("rounded-sm", className)}>
      {isLoading ? <Spinner size="sm" color="current" /> : icon}
      {children}
    </HeroButton>
  );
}
