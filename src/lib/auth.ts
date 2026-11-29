import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/** Device cookie. Its value is derived from DEVICE_SECRET, so rotating the secret logs out every device. */
export const DEVICE_COOKIE = "infopad_device";
export const DEVICE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

export function deviceToken(secret: string): string {
  return createHmac("sha256", secret).update("infopad-device-v1").digest("hex");
}

/** Constant-time string comparison. Hashing first makes lengths equal. */
export function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function isValidDeviceCookie(cookie: string | undefined, secret: string): boolean {
  if (!cookie) return false;
  return safeEqual(cookie, deviceToken(secret));
}

export function isValidUnlockKey(key: string | null, secret: string): boolean {
  if (!key) return false;
  return safeEqual(key, secret);
}
