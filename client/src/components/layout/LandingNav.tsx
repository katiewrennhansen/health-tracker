import { Link, useNavigate } from "react-router";
import { KinevoLogo } from "@/components/layout/KinevoLogo";
import { Button } from "@/ui";

/** The landing page's top bar: the logo, and buttons to sign in and sign up. */
export function LandingNav({
  displayButtons = true,
}: {
  displayButtons?: boolean;
}) {
  const navigate = useNavigate();

  return (
    <nav
      aria-label="Main"
      className="flex items-center justify-between gap-4 py-2"
    >
      <Link to="/" className="flex items-center gap-3">
        <KinevoLogo />
      </Link>
      {displayButtons && (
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
      )}
    </nav>
  );
}
