import "server-only";
import { randomUUID } from "node:crypto";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { device } from "@/db/schema";
import { hashDeviceToken, looksLikeDeviceToken, newDeviceToken } from "./device-token";

/**
 * Approved devices. The proxy checks the device cookie on every request, so results are cached
 * per server instance for a minute: revoking a device takes effect within ~60 s.
 */
const CACHE_MS = 60_000;
const LAST_SEEN_EVERY_MS = 60 * 60_000;
const cache = new Map<string, { id: string | null; at: number }>();
const lastSeenWritten = new Map<string, number>();

export async function verifyDeviceToken(token: string | undefined): Promise<string | null> {
  if (!looksLikeDeviceToken(token)) return null;
  const hash = hashDeviceToken(token);
  const now = Date.now();
  const hit = cache.get(hash);
  if (hit && now - hit.at < CACHE_MS) return hit.id;

  const [row] = await db()
    .select({ id: device.id })
    .from(device)
    .where(and(eq(device.tokenHash, hash), isNull(device.revokedAt)));
  const id = row?.id ?? null;
  cache.set(hash, { id, at: now });

  if (id && now - (lastSeenWritten.get(id) ?? 0) > LAST_SEEN_EVERY_MS) {
    lastSeenWritten.set(id, now);
    void db()
      .update(device)
      .set({ lastSeenAt: new Date(now) })
      .where(eq(device.id, id))
      .catch(() => {});
  }
  return id;
}

/** Approve a device; returns the key for its cookie (shown nowhere else, only the hash is stored). */
export async function approveDevice(
  name: string,
  approvedBy: string,
): Promise<{ id: string; token: string }> {
  const token = newDeviceToken();
  const id = randomUUID();
  await db()
    .insert(device)
    .values({ id, name: name.trim().slice(0, 60) || "Enhet", tokenHash: hashDeviceToken(token), approvedBy });
  return { id, token };
}

export async function revokeDevice(id: string) {
  await db().update(device).set({ revokedAt: new Date() }).where(eq(device.id, id));
  cache.clear();
}

export type DeviceRow = { id: string; name: string; createdAt: Date; lastSeenAt: Date | null };

export async function listDevices(): Promise<DeviceRow[]> {
  return db()
    .select({ id: device.id, name: device.name, createdAt: device.createdAt, lastSeenAt: device.lastSeenAt })
    .from(device)
    .where(isNull(device.revokedAt))
    .orderBy(desc(device.createdAt));
}
