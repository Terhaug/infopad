import { createHash, randomBytes } from "node:crypto";

export const DEVICE_COOKIE = "infopad_device";
/** Browsers cap cookie lifetime at ~400 days; one year, then approve the device again. */
export const DEVICE_COOKIE_MAX_AGE = 365 * 24 * 60 * 60;

/** A new device key: 32 random bytes. Only its hash is stored, so a database leak can't unlock devices. */
export function newDeviceToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashDeviceToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Cheap shape check before any database lookup (43 base64url chars = 32 bytes). */
export function looksLikeDeviceToken(value: string | undefined): value is string {
  return !!value && /^[A-Za-z0-9_-]{43}$/.test(value);
}
