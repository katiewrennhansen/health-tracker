import { getAuth } from "@clerk/express";
import type { Request, RequestHandler } from "express";

/** Rejects requests that have no signed-in user with a JSON 401. */
export const requireSignedIn: RequestHandler = (req, res, next) => {
  if (!getAuth(req).userId) {
    res.status(401).json({ error: "Sign in required" });
    return;
  }
  next();
};

/**
 * The signed-in user's Clerk ID, from the verified session. Use this (never the request body,
 * query or headers) to scope every database query. Only valid on routes behind `requireSignedIn`.
 */
export const signedInUserId = (req: Request): string => {
  const { userId } = getAuth(req);
  if (!userId) {
    throw new Error("signedInUserId() used on a route without requireSignedIn");
  }
  return userId;
};

/**
 * The response body Clerk's `useReverification` hook recognises (see Clerk's reverification guide):
 * the client shows Clerk's "confirm it's you" prompt, then retries the request. "strict" means the
 * user verified with a first factor (e.g. password or email code) within the last 10 minutes.
 */
const reverificationRequired = {
  clerk_error: {
    type: "forbidden",
    reason: "reverification-error",
    metadata: { reverification: "strict" },
  },
};

/**
 * For sensitive actions such as deleting the account: rejects the request with Clerk's
 * reverification error (403) unless the user verified their credentials in the last 10 minutes.
 * The check reads the verified session token, so the client can't fake it.
 */
export const requireRecentVerification: RequestHandler = (req, res, next) => {
  if (!getAuth(req).has({ reverification: "strict" })) {
    res.status(403).json(reverificationRequired);
    return;
  }
  next();
};
