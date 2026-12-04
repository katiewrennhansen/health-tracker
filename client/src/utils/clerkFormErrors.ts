import { isClerkAPIResponseError } from "@clerk/react/errors";
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { toast } from "@/ui";

/**
 * Shows the errors from a failed Clerk call (e.g. `signIn.password()`'s `error`): each one about a
 * form field (by Clerk's parameter name, e.g. "password" or "code") goes under that field; anything
 * else, or a non-Clerk failure, is shown as a toast.
 */
export const showClerkFormErrors = <T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fieldsByParam: Partial<Record<string, Path<T>>>,
  fallback: string,
) => {
  if (!isClerkAPIResponseError(error)) {
    toast.danger(fallback);
    return;
  }
  for (const apiError of error.errors) {
    const message = apiError.longMessage ?? apiError.message;
    // Clerk names the request parameter an error is about in `meta.paramName` (e.g. "password").
    const { meta } = apiError as { meta?: { paramName?: string } };
    const field = meta?.paramName ? fieldsByParam[meta.paramName] : undefined;
    if (field) setError(field, { message });
    else toast.danger(message);
  }
};
