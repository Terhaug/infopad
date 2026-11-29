"use server";

import { cookies, headers } from "next/headers";
import { refresh } from "next/cache";
import { getUser } from "@/lib/access/auth";
import { DEVICE_COOKIE, DEVICE_COOKIE_MAX_AGE } from "@/lib/access/device-token";
import { approveDevice, revokeDevice } from "@/lib/access/devices";

type Result = { ok: true } | { ok: false; message: string };

/** Only a signed-in, allowlisted user may approve or revoke devices (a device key alone is not enough). */
async function requireUser() {
  return getUser(await headers());
}

export async function approveThisDevice(name: string): Promise<Result> {
  const user = await requireUser();
  if (!user) return { ok: false, message: "Logg inn for å godkjenne enheter." };
  const { token } = await approveDevice(name, user.id);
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
  const user = await requireUser();
  if (!user) return { ok: false, message: "Logg inn for å fjerne enheter." };
  await revokeDevice(id);
  refresh();
  return { ok: true };
}
