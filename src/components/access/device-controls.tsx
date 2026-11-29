"use client";

import { useState, useTransition } from "react";
import { approveThisDevice, revokeDeviceAction } from "@/app/device-actions";

/** Name this device and approve it (gets its own key, works without signing in afterwards). */
export function DeviceApproval() {
  const [name, setName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="flex flex-wrap items-center gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await approveThisDevice(name);
          setMessage(r.ok ? "Enheten er godkjent." : r.message);
        });
      }}
    >
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Navn, f.eks. Nettbrett gang"
        aria-label="Navn på enheten"
        maxLength={60}
        required
        className="h-12 min-w-0 flex-1 rounded-full bg-secondary px-5 text-lg outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
      />
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-sage px-5 py-3 text-lg text-badge-foreground disabled:opacity-60"
      >
        Godkjenn denne enheten
      </button>
      {message && (
        <p className="w-full text-base text-muted-foreground" role="status">
          {message}
        </p>
      )}
    </form>
  );
}

/** Two taps to revoke (avoids accidental taps on a wall tablet). */
export function RevokeButton({ id, name }: { id: string; name: string }) {
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onBlur={() => setConfirm(false)}
      onClick={() => {
        if (!confirm) return setConfirm(true);
        start(async () => void (await revokeDeviceAction(id)));
      }}
      aria-label={`Fjern ${name}`}
      className={
        confirm
          ? "rounded-full bg-destructive px-4 py-2 text-base text-white"
          : "rounded-full bg-secondary px-4 py-2 text-base text-muted-foreground"
      }
    >
      {confirm ? "Trykk igjen" : "Fjern"}
    </button>
  );
}
