import { ShieldCheck } from "lucide-react";
import { connection } from "next/server";
import { Suspense } from "react";
import { SignInButton } from "@/components/access/sign-in-button";
import { Card, CardContent } from "@/components/ui/card";
import { safeNextPath } from "@/lib/access/next-path";

/** Public sign-in page (Google). Devices that aren't approved and visitors who aren't signed in land here. */
export default function SignInPage({ searchParams }: PageProps<"/logg-inn">) {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <Card className="w-full max-w-md py-8">
        <CardContent className="flex flex-col items-center gap-5 px-8 text-center">
          <ShieldCheck className="size-10 text-sage" aria-hidden />
          <h1 className="text-3xl font-light">InfoPad</h1>
          <Suspense fallback={null}>
            <SignInBody searchParams={searchParams} />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}

async function SignInBody({ searchParams }: { searchParams: PageProps<"/logg-inn">["searchParams"] }) {
  await connection();
  const params = await searchParams;
  const failed = params.feil !== undefined || params.error !== undefined;
  const next = safeNextPath(params.neste, "/enheter");
  return (
    <>
      <p className="text-lg text-muted-foreground">
        Logg inn for å bruke InfoPad på denne enheten. Etterpå kan du godkjenne enheten, så den fungerer uten
        innlogging.
      </p>
      {failed && (
        <p className="rounded-lg bg-destructive/10 px-4 py-2 text-base text-destructive" role="alert">
          Innloggingen ble avvist. Bare godkjente Google-kontoer har tilgang.
        </p>
      )}
      <SignInButton next={next} />
    </>
  );
}
