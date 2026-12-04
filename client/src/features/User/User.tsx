import { Spinner } from "@heroui/react";
import { UserForm } from "@/features/User/UserForm";
import { useUser } from "@/queries/useUser";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/ui";

/** Account page: the user's name, age, height and weight, which they can add or change. */
export function User() {
  const { data: user, isPending, error } = useUser();

  return (
    <section className="flex flex-col gap-6">
      <PageHeader
        title="Account Details"
        description="Your details. Age, height and weight are optional."
      />

      {isPending && <Spinner />}
      {error && <p className="text-danger">Unable to load your details.</p>}
      {/* `user` is null until they first save; the form starts empty then. */}
      {!isPending && !error && (
        <Card title="Your details">
          <UserForm user={user ?? null} />
        </Card>
      )}
    </section>
  );
}
