import { useUser as useClerkUser } from "@clerk/react";
import { Spinner } from "@heroui/react";
import { PageHeader } from "@/components/PageHeader";
import { DeleteAccountSection } from "@/features/User/DeleteAccountSection";
import { EmailSection } from "@/features/User/EmailSection";
import { PasswordSection } from "@/features/User/PasswordSection";
import { UserForm } from "@/features/User/UserForm";
import { useUser } from "@/queries/useUser";
import { Card } from "@/ui";

/**
 * The one place to manage the account: the name and profile (age, height, weight, location), the
 * sign-in email and password, and deleting the account. Name, email and password live in Clerk and
 * are read from there; the rest lives in our database.
 */
export function User() {
  const { data: user, isPending, error } = useUser();
  const { user: clerkUser } = useClerkUser();

  return (
    <section className="flex flex-col gap-6">
      <PageHeader
        title="Account Details"
        description="Your details, sign-in email and password. Age, height, weight and location are optional."
      />

      {isPending && <Spinner />}
      {error && <p className="text-danger">Unable to load your details.</p>}
      {!isPending && !error && (
        <Card>
          <p className="text-xs font-medium tracking-wide text-muted uppercase">
            Your details
          </p>

          <UserForm
            user={user ?? null}
            name={{
              firstName: clerkUser?.firstName ?? "",
              lastName: clerkUser?.lastName ?? "",
            }}
          />
        </Card>
      )}

      <Card>
        <p className="text-xs font-medium tracking-wide text-muted uppercase">
          Email
        </p>
        <EmailSection />
      </Card>
      <Card>
        <p className="text-xs font-medium tracking-wide text-muted uppercase">
          Password
        </p>
        <PasswordSection />
      </Card>
      <Card>
        <p className="text-xs font-medium tracking-wide text-muted uppercase">
          Delete account
        </p>
        <DeleteAccountSection />
      </Card>
    </section>
  );
}
