import { NextResponse, type NextRequest } from "next/server";
import { getUser } from "@/lib/access/auth";
import { DEVICE_COOKIE } from "@/lib/access/device-token";
import { verifyDeviceToken } from "@/lib/access/devices";

/**
 * Access control for every request (except static assets, see `config.matcher`):
 * - an approved device (device cookie, approved by a signed-in user on /enheter), or
 * - a signed-in user (Google via Better Auth) whose email is in ALLOWED_EMAILS.
 * Otherwise pages redirect to /logg-inn and API routes answer 401.
 * Public: the sign-in page and Better Auth's own endpoints (needed to sign in).
 */
const PUBLIC = [/^\/logg-inn$/, /^\/api\/auth\//];

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (PUBLIC.some((re) => re.test(pathname))) return NextResponse.next();

  try {
    if (await verifyDeviceToken(request.cookies.get(DEVICE_COOKIE)?.value)) return NextResponse.next();
    if (await getUser(request.headers)) return NextResponse.next();
  } catch (error) {
    // Fail closed (e.g. database unreachable): no access rather than open access.
    console.error("Access check failed", error instanceof Error ? error.message : "unknown error");
  }

  if (pathname.startsWith("/api/")) {
    return new NextResponse("Unauthorized", { status: 401, headers: { "content-type": "text/plain" } });
  }
  const login = new URL("/logg-inn", request.url);
  // Old unlock links carried a secret in the query: never copy that into the login URL.
  if (pathname !== "/" && pathname !== "/unlock") login.searchParams.set("neste", pathname + search);
  return NextResponse.redirect(login);
}

export const config = {
  // Public: build assets, favicon, the PWA manifest and app icons (no personal data; browsers
  // fetch manifests without cookies, so they must not be blocked).
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icons/).*)"],
};
