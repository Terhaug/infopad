"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/access/auth-client";

/** "Logg inn med Google" → Google → back to `next` (a same-site path, validated on the server). */
export function SignInButton({ next }: { next: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await authClient.signIn.social({
          provider: "google",
          callbackURL: next,
          errorCallbackURL: "/logg-inn?feil=1",
        });
      }}
      className="flex items-center gap-3 rounded-full bg-foreground px-6 py-3 text-lg text-background disabled:opacity-60"
    >
      <GoogleMark />
      {busy ? "Sender deg til Google …" : "Logg inn med Google"}
    </button>
  );
}

export function SignOutButton() {
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await authClient.signOut();
        router.replace("/logg-inn");
        router.refresh();
      }}
      className="rounded-full bg-secondary px-4 py-2 text-base text-muted-foreground"
    >
      Logg ut
    </button>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.6 2.3 2.3 6.6 2.3 12s4.3 9.7 9.7 9.7c5.6 0 9.3-3.9 9.3-9.5 0-.6-.1-1.1-.2-1.6H12z"
      />
    </svg>
  );
}
