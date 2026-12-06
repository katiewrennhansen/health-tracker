import { Skeleton as HeroSkeleton } from "@heroui/react";
import clsx from "clsx";

type SkeletonProps = {
  /** Size and shape, e.g. "h-4 w-32" for a line of text or "size-10 rounded-full" for an avatar. */
  className?: string;
};

/**
 * One grey placeholder block, shown in place of content while it loads. Size it with Tailwind
 * classes; corners default to the app's `rounded-sm`. Build loading states from these (see
 * `ui/skeletons/`) rather than a spinner, so the page keeps its shape while data arrives.
 */
export function Skeleton({ className }: SkeletonProps) {
  return <HeroSkeleton className={clsx("rounded-sm", className)} />;
}
