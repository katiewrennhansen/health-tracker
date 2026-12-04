import { createBrowserRouter } from "react-router";
import { App } from "@/App";
import {
  RequireSignedIn,
  RequireSignedOut,
} from "@/components/layout/RouteGuards";
import { CheckIn } from "@/features/CheckIns/CheckIn";
import { History } from "@/features/History/History";
import { Landing } from "@/features/Landing/Landing";
import { LogEvents } from "@/features/LogEvents/LogEvents";
import { SignIn } from "@/features/Authentication/SignIn";
import { SignUp } from "@/features/Authentication/SignUp";
import { Today } from "@/features/Today/Today";
import { User } from "@/features/User/User";

export const router = createBrowserRouter([
  {
    element: <App />,
    children: [
      {
        element: <RequireSignedIn />,
        children: [
          { path: "dashboard", element: <Today /> },
          { path: "check-in", element: <CheckIn /> },
          { path: "log", element: <LogEvents /> },
          { path: "history", element: <History /> },
          { path: "user", element: <User /> },
        ],
      },
      {
        element: <RequireSignedOut />,
        // The landing page, and sign up / sign in. The `/*` lets Clerk use sub-paths for its own steps, such as email verification.
        children: [
          { index: true, element: <Landing /> },
          { path: "sign-up/*", element: <SignUp /> },
          { path: "sign-in/*", element: <SignIn /> },
        ],
      },
    ],
  },
]);
