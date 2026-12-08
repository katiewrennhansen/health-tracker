import clsx from "clsx";
import { useClerk, useUser } from "@clerk/react";
import { Avatar, Dropdown, type Key } from "@heroui/react";
import { useNavigate } from "react-router";
import { UserCircleIcon } from "@heroicons/react/24/outline";

/** Avatar with the user's initials; opens a menu to go to the Account page or sign out. */
export function AccountMenu({ isExpanded }: { isExpanded: boolean }) {
  const { user } = useUser();
  const { signOut } = useClerk();
  const navigate = useNavigate();

  const handleSelect = (key: Key) => {
    // The app's own Account page manages everything, including the Clerk sign-in details.
    if (key === "profile") void navigate("/user");
    if (key === "sign-out") void signOut();
  };

  return (
    <Dropdown>
      <Dropdown.Trigger
        aria-label="Account"
        className={clsx(
          "flex w-full items-center gap-3",
          !isExpanded && "justify-center",
        )}
      >
        <Avatar className="shrink-0">
          {user?.hasImage && (
            <Avatar.Image src={user.imageUrl} alt="User avatar" />
          )}
          <Avatar.Fallback>{user?.firstName}</Avatar.Fallback>
        </Avatar>
        {isExpanded && <span className="font-medium">Account</span>}
      </Dropdown.Trigger>
      <Dropdown.Popover placement="top start" className="rounded-sm">
        <Dropdown.Menu
          aria-label="Account"

          onAction={handleSelect}
        >
          <Dropdown.Item
            id="profile"
            textValue="Account Details"
            className="rounded-sm"
          >
            <UserCircleIcon className="size-5 shrink-0" aria-hidden />
            Account Details
          </Dropdown.Item>
          <Dropdown.Item
            id="sign-out"
            textValue="Sign out"
            variant="danger"
            className="rounded-sm"
          >
            Sign out
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
