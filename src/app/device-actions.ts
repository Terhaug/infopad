"use server";

import { cookies, headers } from "next/headers";
import { refresh } from "next/cache";
import { getAdmin } from "@/lib/access/auth";
import { DEVICE_COOKIE, DEVICE_COOKIE_MAX_AGE } from "@/lib/access/device-token";
import { approveDevice, revokeDevice } from "@/lib/access/devices";

type Result = { ok: true } | { ok: false; message: string };

/** Only an admin (ADMIN_EMAILS, signed in) may approve or revoke devices. A device key is not enough. */
async function requireAdmin() {
  return getAdmin(await headers());
}

export async function approveThisDevice(name: string): Promise<Result> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, message: "Bare administrator kan godkjenne enheter." };
  const { token } = await approveDevice(name, admin.id);
  (await cookies()).set(DEVICE_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DEVICE_COOKIE_MAX_AGE,
  });
  refresh();
  return { ok: true };
}

export async function revokeDeviceAction(id: string): Promise<Result> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, message: "Bare administrator kan fjerne enheter." };
  await revokeDevice(id);
  refresh();
  return { ok: true };
}
