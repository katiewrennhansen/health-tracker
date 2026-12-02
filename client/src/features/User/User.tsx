import { Spinner } from "@heroui/react";
import { UserForm } from "@/features/User/UserForm";
import { useUser } from "@/queries/useUser";
import { Card } from "@/ui";

/** Account page: the user's name, age, height and weight, which they can add or change. */
export function User() {
  const { data: user, isPending, error } = useUser();

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold">Account</h1>
        <p className="text-muted">
          Your details. Age, height and weight are optional.
        </p>
      </header>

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
