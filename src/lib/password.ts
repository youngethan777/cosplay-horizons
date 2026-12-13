/**
 * Cosplay Horizons account password rule (Ethan, Dec 13, 2026):
 * at least 10 characters, at least one uppercase letter, at least one
 * lowercase letter, and at least one number. No special character is
 * required. Stronger than a bare minimum, not banking level.
 *
 * Used by the sign up form in the browser and rechecked on the server
 * anywhere a password is set through this codebase. Supabase Auth has
 * its own policy setting too; the deploy notes ask for it to be set to
 * match in the Supabase dashboard.
 */
export const PASSWORD_MIN_LENGTH = 10;

export const PASSWORD_RULE_TEXT =
  'At least 10 characters, with at least one uppercase letter, one lowercase letter, and one number.';

/** Returns the list of requirements the password still misses. */
export function passwordProblems(password: string): string[] {
  const problems: string[] = [];
  if (password.length < PASSWORD_MIN_LENGTH) {
    problems.push(`at least ${PASSWORD_MIN_LENGTH} characters`);
  }
  if (!/[A-Z]/.test(password)) problems.push('one uppercase letter');
  if (!/[a-z]/.test(password)) problems.push('one lowercase letter');
  if (!/[0-9]/.test(password)) problems.push('one number');
  return problems;
}

export function isPasswordValid(password: string): boolean {
  return passwordProblems(password).length === 0;
}

/** Plain error message naming exactly what is missing. */
export function passwordErrorMessage(password: string): string | null {
  const problems = passwordProblems(password);
  if (problems.length === 0) return null;
  return `Your password still needs ${problems.join(', ')}.`;
}
