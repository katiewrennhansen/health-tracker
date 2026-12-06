import { useEffect } from "react";
import { isRouteErrorResponse, useRouteError } from "react-router";
import { PageHeader } from "@/components/PageHeader";
import { NotFound } from "@/features/Errors/NotFound";
import { Button } from "@/ui";

/**
 * Shown in place of a page that crashed while rendering (the routes' `errorElement`), instead of
 * React Router's bare default screen. Logs the error for debugging, but shows the user only a plain
 * message and ways to recover, never the error's details.
 */
export function RouteError() {
  const error = useRouteError();

  useEffect(() => {
    console.error(error);
  }, [error]);

  if (isRouteErrorResponse(error) && error.status === 404) return <NotFound />;

  return (
    <section className="flex flex-col items-start gap-6">
      <PageHeader
        title="Something went wrong"
        description="This page hit an unexpected problem. Reloading usually fixes it; your saved data is safe."
      />
      <div className="flex flex-wrap gap-2">
        <Button onPress={() => window.location.reload()}>Reload page</Button>
      </div>
    </section>
  );
}
