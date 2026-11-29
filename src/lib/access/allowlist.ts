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
