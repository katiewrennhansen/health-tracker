import { isRouteErrorResponse, useRouteError } from "react-router";
import { PageHeader } from "@/components/PageHeader";
import { NotFound } from "@/features/Errors/NotFound";
import { Button } from "@/ui";

export function RouteError() {
  const error = useRouteError();

  if (isRouteErrorResponse(error) && error.status === 404) return <NotFound />;

  return (
    <section className="flex flex-col items-start gap-6">
      <PageHeader
        title="Something went wrong"
        description="This page hit an unexpected problem. Reloading usually fixes it."
      />
      <div className="flex flex-wrap gap-2">
        <Button onPress={() => window.location.reload()}>Reload page</Button>
      </div>
    </section>
  );
}
