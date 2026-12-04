import { Link } from "react-router";
import { KinevoLogo } from "@/components/layout/KinevoLogo";

/** The bar across the top of the sign-in and sign-up pages: the Kinevo logo and name, linking to the landing page. */
export function AuthNavbar() {
  return (
    <header className="flex items-center justify-between gap-4 pb-4">
      <Link to="/" className="flex items-center gap-3">
        <KinevoLogo />
      </Link>
    </header>
  );
}
