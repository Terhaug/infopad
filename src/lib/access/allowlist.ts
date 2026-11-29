/**
 * Who may sign in: emails from the ALLOWED_EMAILS env var (comma or whitespace separated).
 * Personal data, so only in env vars, never in the repo. Empty list = nobody gets in.
 */
export function parseAllowlist(raw: string | undefined): Set<string> {
  return new Set(
    (raw ?? "")
      .split(/[\s,;]+/)
      .map((e) => e.trim().toLowerCase())
      .filter((e) => e.includes("@")),
  );
}

export function isAllowedEmail(email: string | null | undefined, allowlist: Set<string>): boolean {
  return !!email && allowlist.has(email.trim().toLowerCase());
}

/**
 * Access lists from env (personal data, never in the repo):
 * - ADMIN_EMAILS: may approve/revoke devices and connect/disconnect Spotify (the owner).
 * - ALLOWED_EMAILS: may sign in and use InfoPad. Admins are always allowed.
 * Empty ADMIN_EMAILS = nobody can manage devices (fails closed).
 */
export function accessLists(env: { ALLOWED_EMAILS?: string; ADMIN_EMAILS?: string }) {
  const admins = parseAllowlist(env.ADMIN_EMAILS);
  const allowed = new Set([...parseAllowlist(env.ALLOWED_EMAILS), ...admins]);
  return { allowed, admins };
}
