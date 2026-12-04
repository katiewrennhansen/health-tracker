import { Outlet } from "react-router";
import { LandingNav } from "@/components/layout/LandingNav";

/** The signed-out pages (sign in, sign up, password reset): the Kinevo navbar over a centred card. */
export function AuthLayout() {
  return (
    <div className="flex min-h-[calc(100dvh-3rem)] flex-col gap-10">
      <LandingNav displayButtons={false} />
      <div className="mx-auto w-full max-w-md">
        <Outlet />
      </div>
    </div>
  );
}
