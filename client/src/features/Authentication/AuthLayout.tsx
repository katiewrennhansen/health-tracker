import { Outlet } from "react-router";
import { AuthNavbar } from "@/features/Authentication/AuthNavbar";

/** The signed-out pages (sign in, sign up, password reset): the Kinevo navbar over a centred card. */
export function AuthLayout() {
  return (
    <div className="flex min-h-[calc(100dvh-3rem)] flex-col gap-10">
      <AuthNavbar />
      <div className="mx-auto w-full max-w-md">
        <Outlet />
      </div>
    </div>
  );
}
