import { PageHeader } from "@/components/PageHeader";

/** For an address that matches no page (e.g. a mistyped or old link). */
export function NotFound() {
  return (
    <section className="flex flex-col items-start gap-6">
      <PageHeader
        title="Page not found"
        description="There's no page at this address. It may have moved, or the link may be mistyped."
      />
    </section>
  );
}
