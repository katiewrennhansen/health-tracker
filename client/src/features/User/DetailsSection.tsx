import type { User } from "@health-tracker/shared";
import { useState } from "react";
import { AccountCardHeader } from "@/features/User/AccountCardHeader";
import { DetailsSummary } from "@/features/User/DetailsSummary";
import { UserForm } from "@/features/User/UserForm";
import { Card } from "@/ui";

type DetailsSectionProps = {
  /** The saved profile, or null if the user hasn't saved one yet. */
  user: User | null;
  /** The user's name, from Clerk. */
  name: { firstName: string; lastName: string };
};

/** The "Your details" card: the saved name and profile, with Edit opening the form. */
export function DetailsSection({ user, name }: DetailsSectionProps) {
  const [isEditing, setIsEditing] = useState(false);

  return (
    <Card>
      <div className="flex flex-col gap-2">
        <AccountCardHeader
          title="Your details"
          onEdit={isEditing ? undefined : () => setIsEditing(true)}
        />
        {isEditing ? (
          <UserForm
            user={user}
            name={name}
            onClose={() => setIsEditing(false)}
          />
        ) : (
          <DetailsSummary user={user} name={name} />
        )}
      </div>
    </Card>
  );
}
