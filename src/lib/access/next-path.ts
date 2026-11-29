/**
 * Where to go after signing in. Only same-site paths ("/kontroller?vis=musikk"), never another
 * origin ("//evil.example", "https://…"), so the login page can't be used as an open redirect.
 */
export function safeNextPath(value: string | string[] | undefined, fallback = "/"): string {
  const v = Array.isArray(value) ? value[0] : value;
  if (!v || !v.startsWith("/") || v.startsWith("//") || v.startsWith("/\\")) return fallback;
  return v;
}
