import {
  isClerkAPIResponseError,
  isReverificationCancelledError,
} from "@clerk/react/errors";

/**
 * What to tell the user when a Clerk call fails: Clerk's own explanation (e.g. "Password is
 * incorrect" or "That email address is taken"), or `fallback`. Returns null when the user closed
 * Clerk's "confirm it's you" prompt, since that isn't an error to show.
 */
export const clerkErrorMessage = (
  error: unknown,
  fallback: string,
): string | null => {
  if (isReverificationCancelledError(error)) return null;
  if (isClerkAPIResponseError(error)) {
    const [first] = error.errors;
    return first?.longMessage ?? first?.message ?? fallback;
  }
  return fallback;
};
