import { Link, useNavigate } from "react-router";
import { PulseIcon } from "@/components/layout/PulseIcon";
import { Button } from "@/ui";

/** The landing page's top bar: the logo, and buttons to sign in and sign up. */
export function LandingNav() {
  const navigate = useNavigate();

  return (
    <nav
      aria-label="Main"
      className="flex items-center justify-between gap-4 py-2"
    >
      <Link to="/" className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-sm bg-accent text-accent-foreground">
          <PulseIcon />
        </span>
        <span className="text-lg font-semibold">Kinevo</span>
      </Link>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onPress={() => void navigate("/sign-in")}
        >
          Sign in
        </Button>
        <Button size="sm" onPress={() => void navigate("/sign-up")}>
          Sign up
        </Button>
      </div>
    </nav>
  );
}
