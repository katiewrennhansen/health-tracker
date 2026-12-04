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
import { AuthLayout } from "@/features/Authentication/AuthLayout";
import { ForgotPassword } from "@/features/Authentication/ForgotPassword";
import { SignIn } from "@/features/Authentication/SignIn";
import { SignUp } from "@/features/Authentication/SignUp";
import { SignUpContinue } from "@/features/Authentication/SignUpContinue";
import { SsoCallback } from "@/features/Authentication/SsoCallback";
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
        children: [
          // The public landing page, with its own navbar.
          { index: true, element: <Landing /> },
          {
            // The custom sign-in and sign-up pages, under the Kinevo navbar.
            element: <AuthLayout />,
            children: [
              { path: "sign-in", element: <SignIn /> },
              { path: "sign-in/forgot-password", element: <ForgotPassword /> },
              { path: "sign-up", element: <SignUp /> },
              { path: "sign-up/continue", element: <SignUpContinue /> },
              // Where Google sends users back to (see SignIn/SignUp's `sso()` calls).
              { path: "sso-callback", element: <SsoCallback /> },
            ],
          },
        ],
      },
    ],
  },
]);
