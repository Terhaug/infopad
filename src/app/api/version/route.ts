/**
 * The build this deployment runs (commit SHA, inlined at build time via next.config `env`).
 * Browsers compare it with their own build and reload when a new version is deployed.
 */
export function GET() {
  return Response.json(
    { build: process.env.INFOPAD_BUILD_ID ?? "dev" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
