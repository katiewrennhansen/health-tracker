import { HandleSSOCallback } from "@clerk/react";
import { Spinner } from "@heroui/react";
import { useNavigate } from "react-router";
import { goToAppAfterSignIn } from "@/utils/goToAppAfterSignIn";

/**
 * Where Google sends the user back to. Clerk's `HandleSSOCallback` finishes the sign-in or sign-up
 * and calls one of these: the app once signed in, sign-in if it failed, or the "continue" page if a
 * new account still needs details.
 */
export function SsoCallback() {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col items-center gap-3 py-10 text-muted">
      <Spinner />
      <p>Signing you in…</p>
      <HandleSSOCallback
        navigateToApp={goToAppAfterSignIn(navigate)}
        navigateToSignIn={() => void navigate("/sign-in")}
        navigateToSignUp={() => void navigate("/sign-up/continue")}
      />
    </div>
  );
}
