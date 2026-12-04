import type { SetActiveNavigate } from "@clerk/react/types";
import type { NavigateFunction } from "react-router";
import { toast } from "@/ui";

/**
 * The `navigate` callback for Clerk's `finalize()` once someone has signed in or up: goes to the dashboard (Today).
 * Follows Clerk's custom-flow guide: the URL is passed through `decorateUrl` (which keeps Safari's
 * cookies fresh, and may turn it into a full URL to load), and a session with a pending task (e.g.
 * an organization to pick) isn't sent on, since this app has no pages for those tasks.
 */
export const goToAppAfterSignIn =
  (navigate: NavigateFunction): SetActiveNavigate =>
  async ({ session, decorateUrl }) => {
    if (session.currentTask) {
      toast.danger(
        "Your account needs an extra step that isn't supported here yet.",
      );
      return;
    }
    const url = decorateUrl("/dashboard");
    if (url.startsWith("http")) {
      window.location.href = url;
      return;
    }
    await navigate(url);
  };
