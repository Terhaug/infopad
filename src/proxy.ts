import { NextResponse, type NextRequest } from "next/server";
import {
  DEVICE_COOKIE,
  DEVICE_COOKIE_MAX_AGE,
  deviceToken,
  isValidDeviceCookie,
  isValidUnlockKey,
} from "@/lib/auth";

/**
 * Device protection: every request needs the device cookie, otherwise 404.
 * A device gets the cookie by opening /unlock?key=<DEVICE_SECRET> once.
 * Fails closed: without DEVICE_SECRET configured, everything is 404.
 */
export function proxy(request: NextRequest) {
  const secret = process.env.DEVICE_SECRET?.trim();
  if (!secret) return notFound();

  const { pathname, searchParams } = request.nextUrl;

  if (pathname === "/unlock") {
    if (!isValidUnlockKey(searchParams.get("key"), secret)) return notFound();
    const response = NextResponse.redirect(new URL("/", request.url));
    response.cookies.set(DEVICE_COOKIE, deviceToken(secret), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: DEVICE_COOKIE_MAX_AGE,
    });
    return response;
  }

  if (!isValidDeviceCookie(request.cookies.get(DEVICE_COOKIE)?.value, secret)) {
    return notFound();
  }
  return NextResponse.next();
}

function notFound() {
  return new NextResponse("Not Found", {
    status: 404,
    headers: { "content-type": "text/plain; charset=utf-8", "x-robots-tag": "noindex" },
  });
}

export const config = {
  // Public: build assets, favicon, the PWA manifest and app icons (no personal data; browsers
  // fetch manifests without cookies, so they must not 404).
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icons/).*)"],
};
