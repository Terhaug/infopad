import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { accessLists, isAllowedEmail } from "./allowlist";

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

/** Read per call, so a changed env var applies on the next deploy without code changes. */
const lists = () =>
  accessLists({ ALLOWED_EMAILS: process.env.ALLOWED_EMAILS, ADMIN_EMAILS: process.env.ADMIN_EMAILS });
export const allowlist = () => lists().allowed;

/**
 * Where InfoPad runs. Must match the Google OAuth redirect URIs exactly.
 * Vercel production: the project's production domain (system env var). Locally: 127.0.0.1:3000
 * (same host as the Spotify setup). BETTER_AUTH_URL overrides both.
 */
export function authBaseUrl(): string {
  if (process.env.BETTER_AUTH_URL) return process.env.BETTER_AUTH_URL;
  if (process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return "http://127.0.0.1:3000";
}

function create() {
  return betterAuth({
    appName: "InfoPad",
    baseURL: authBaseUrl(),
    secret: required("BETTER_AUTH_SECRET"),
    database: drizzleAdapter(db(), {
      provider: "pg",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
    // Google only: no passwords to leak. Accounts are created on first sign-in, but only
    // for allowlisted emails (hooks below).
    socialProviders: {
      google: {
        clientId: required("GOOGLE_CLIENT_ID"),
        clientSecret: required("GOOGLE_CLIENT_SECRET"),
        prompt: "select_account",
      },
    },
    account: { encryptOAuthTokens: true },
    session: {
      expiresIn: 30 * 24 * 60 * 60, // 30 days; devices don't need a session (device keys)
      updateAge: 24 * 60 * 60,
      cookieCache: { enabled: true, maxAge: 5 * 60 }, // signed, avoids a DB read per request
    },
    databaseHooks: {
      user: {
        create: {
          before: async (u) => (isAllowedEmail(u.email, allowlist()) ? undefined : false),
        },
      },
      session: {
        create: {
          // Also re-checked on every sign-in, so removing someone from ALLOWED_EMAILS locks them out.
          before: async (s) => {
            const [owner] = await db()
              .select({ email: schema.user.email })
              .from(schema.user)
              .where(eq(schema.user.id, s.userId));
            return isAllowedEmail(owner?.email, allowlist()) ? undefined : false;
          },
        },
      },
    },
    onAPIError: { errorURL: "/logg-inn" },
    plugins: [nextCookies()],
  });
}

let instance: ReturnType<typeof create> | null = null;

/** Created on first use, so builds and tests don't need the auth env vars. */
export function auth() {
  instance ??= create();
  return instance;
}

export type SignedInUser = { id: string; email: string; name: string; isAdmin: boolean };

/** The signed-in, allowlisted user for these request headers, or null. */
export async function getUser(headers: Headers): Promise<SignedInUser | null> {
  if (!process.env.BETTER_AUTH_SECRET) return null;
  const result = await auth().api.getSession({ headers });
  if (!result || !isAllowedEmail(result.user.email, allowlist())) return null;
  return {
    id: result.user.id,
    email: result.user.email,
    name: result.user.name,
    isAdmin: isAllowedEmail(result.user.email, lists().admins),
  };
}

/** The signed-in user if they are an admin (ADMIN_EMAILS), else null. */
export async function getAdmin(headers: Headers): Promise<SignedInUser | null> {
  const user = await getUser(headers);
  return user?.isAdmin ? user : null;
}
