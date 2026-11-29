import { Laptop } from "lucide-react";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";
import { DeviceApproval, RevokeButton } from "@/components/access/device-controls";
import { SignInButton, SignOutButton } from "@/components/access/sign-in-button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/widget";
import { getUser } from "@/lib/access/auth";
import { DEVICE_COOKIE } from "@/lib/access/device-token";
import { listDevices, verifyDeviceToken } from "@/lib/access/devices";
import { formatClock, formatLongDate } from "@/lib/time";

/** Devices and sign-in: approve this device, see and revoke approved devices, sign out. */
export default function DevicesPage() {
  return (
    <section className="mx-auto flex h-full min-h-0 w-full max-w-3xl flex-col gap-3 overflow-y-auto">
      <h2 className="pl-1 text-sm font-medium tracking-[0.18em] text-muted-foreground uppercase">
        Enheter og tilgang
      </h2>
      <Suspense fallback={<Skeleton className="h-64" />}>
        <Devices />
      </Suspense>
    </section>
  );
}

function when(date: Date | null) {
  if (!date) return "aldri";
  return `${formatLongDate(date).toLowerCase()} kl. ${formatClock(date)}`;
}

async function Devices() {
  await connection();
  const [user, thisDevice] = await Promise.all([
    getUser(await headers()),
    verifyDeviceToken((await cookies()).get(DEVICE_COOKIE)?.value),
  ]);

  if (!user) {
    return (
      <Card className="py-6">
        <CardContent className="flex flex-col items-center gap-4 px-6 text-center">
          <p className="text-lg">Denne enheten er godkjent, men ingen er logget inn.</p>
          <p className="text-base text-muted-foreground">Logg inn for å godkjenne eller fjerne enheter.</p>
          <SignInButton next="/enheter" />
        </CardContent>
      </Card>
    );
  }

  const devices = await listDevices();
  return (
    <>
      <Card className="py-4">
        <CardContent className="flex items-center justify-between gap-4 px-5">
          <span className="text-lg">
            Logget inn som <span className="font-medium">{user.email}</span>
          </span>
          <SignOutButton />
        </CardContent>
      </Card>

      <Card className="py-4">
        <CardContent className="flex flex-col gap-3 px-5">
          <h3 className="text-lg font-medium">Denne enheten</h3>
          {thisDevice ? (
            <p className="text-base text-muted-foreground">
              Godkjent. Den fungerer uten innlogging (i opptil ett år, eller til den fjernes under).
            </p>
          ) : (
            <DeviceApproval />
          )}
        </CardContent>
      </Card>

      <Card className="py-4">
        <CardContent className="flex flex-col gap-2 px-5">
          <h3 className="text-lg font-medium">Godkjente enheter</h3>
          {devices.length === 0 && (
            <p className="text-base text-muted-foreground">Ingen enheter er godkjent ennå.</p>
          )}
          <ul className="flex flex-col gap-2">
            {devices.map((d) => (
              <li key={d.id} className="flex items-center gap-3 rounded-lg bg-secondary/60 px-4 py-3">
                <Laptop className="size-5 text-muted-foreground" aria-hidden />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-lg">
                    {d.name}
                    {d.id === thisDevice && <span className="text-sm text-sage"> · denne enheten</span>}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    Godkjent {when(d.createdAt)} · sist sett {when(d.lastSeenAt)}
                  </span>
                </span>
                <RevokeButton id={d.id} name={d.name} />
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </>
  );
}
