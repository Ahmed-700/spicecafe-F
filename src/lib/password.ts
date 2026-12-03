// Rules and messages for changing the admin password (used by the My Account
// page in the browser and checked again by the server action).

export const MIN_PASSWORD = 8;
/** Supabase (bcrypt) only uses the first 72 bytes of a password. */
export const MAX_PASSWORD = 72;

export type PasswordInput = { current: string; next: string; confirm: string };

/** First problem with the form, in plain words, or null when it's fine. */
export function passwordProblem({ current, next, confirm }: PasswordInput): string | null {
  if (!current) return "Enter your current password.";
  if (next.length < MIN_PASSWORD) return `The new password must be at least ${MIN_PASSWORD} characters.`;
  if (new TextEncoder().encode(next).length > MAX_PASSWORD) return `The new password is too long (max ${MAX_PASSWORD} characters).`;
  if (next.trim() !== next) return "The new password can't start or end with a space.";
  if (next === current) return "The new password must be different from your current one.";
  if (next !== confirm) return "The two new passwords don't match.";
  return null;
}

/** Turn a Supabase error from updateUser into a message the owner understands. */
export function friendlyPasswordError(error: { code?: string; message?: string } | null | undefined): string {
  const code = error?.code ?? "";
  const message = error?.message ?? "";
  if (code === "same_password") return "The new password must be different from your current one.";
  if (code === "weak_password" || /weak|at least|characters/i.test(message)) {
    return `That password is too weak. Use at least ${MIN_PASSWORD} characters, mixing letters and numbers.`;
  }
  if (code === "invalid_credentials" || /current password|invalid.*password/i.test(message)) return "Your current password is wrong.";
  if (code === "reauthentication_needed" || code === "session_not_found" || code === "session_expired") {
    return "For safety, please log out, log in again, and then change your password.";
  }
  if (code === "over_request_rate_limit") return "Too many attempts. Please wait a few minutes and try again.";
  return "Couldn't change the password. Please check your internet connection and try again.";
}
