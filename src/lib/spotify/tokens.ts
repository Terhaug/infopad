import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { spotifyAuth } from "@/db/schema";
import { decrypt, encrypt, parseKey } from "@/lib/crypto";
import { isUsable, nextTokenRow, type TokenResponse } from "./token-row";

const ROW_ID = "household";

export const SPOTIFY_SCOPES = [
  "user-read-playback-state",
  "user-modify-playback-state",
  "user-read-currently-playing",
  "playlist-read-private",
  "playlist-read-collaborative",
];

export class SpotifyNotConnected extends Error {
  constructor() {
    super("Spotify is not connected");
  }
}

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

const key = () => parseKey(process.env.TOKEN_ENCRYPTION_KEY);
const seal = (plain: string) => encrypt(plain, key());
const open = (sealed: string) => decrypt(sealed, key());

export function authorizeUrl(state: string, redirectUri: string): string {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: required("SPOTIFY_CLIENT_ID"),
    scope: SPOTIFY_SCOPES.join(" "),
    redirect_uri: redirectUri,
    state,
  });
  return `https://accounts.spotify.com/authorize?${params}`;
}

/** POST to Spotify's token endpoint with the client secret (server only, never the browser). */
async function tokenRequest(body: Record<string, string>): Promise<TokenResponse> {
  const basic = Buffer.from(`${required("SPOTIFY_CLIENT_ID")}:${required("SPOTIFY_CLIENT_SECRET")}`).toString(
    "base64",
  );
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
    cache: "no-store",
  });
  if (!res.ok) {
    // Never log the response body: it could echo token material.
    const error = new Error(`Spotify token endpoint responded ${res.status}`) as Error & { status: number };
    error.status = res.status;
    throw error;
  }
  return (await res.json()) as TokenResponse;
}

// Per serverless instance: avoids a DB read on every call. The DB copy is shared across instances.
let memory: { token: string; expiresAt: Date } | null = null;
let inflight: Promise<string> | null = null;

async function save(row: ReturnType<typeof nextTokenRow>) {
  await db()
    .insert(spotifyAuth)
    .values({ id: ROW_ID, ...row, updatedAt: new Date() })
    .onConflictDoUpdate({ target: spotifyAuth.id, set: { ...row, updatedAt: new Date() } });
  memory = { token: open(row.accessTokenEnc), expiresAt: row.accessTokenExpiresAt };
}

/** OAuth callback: exchange the one-time code and store the (encrypted) tokens. */
export async function connect(code: string, redirectUri: string) {
  const res = await tokenRequest({ grant_type: "authorization_code", code, redirect_uri: redirectUri });
  await save(nextTokenRow(null, res, Date.now(), seal));
}

export async function disconnect() {
  memory = null;
  await db().delete(spotifyAuth).where(eq(spotifyAuth.id, ROW_ID));
}

export async function isConnected(): Promise<boolean> {
  const rows = await db().select({ id: spotifyAuth.id }).from(spotifyAuth).where(eq(spotifyAuth.id, ROW_ID));
  return rows.length > 0;
}

/** Forget the cached access token (after a 401) so the next call refreshes. */
export function invalidateAccessToken() {
  memory = null;
}

async function loadOrRefresh(force: boolean): Promise<string> {
  const [row] = await db().select().from(spotifyAuth).where(eq(spotifyAuth.id, ROW_ID));
  if (!row) throw new SpotifyNotConnected();
  if (!force && row.accessTokenEnc && isUsable(row.accessTokenExpiresAt, Date.now())) {
    memory = { token: open(row.accessTokenEnc), expiresAt: row.accessTokenExpiresAt! };
    return memory.token;
  }
  try {
    const res = await tokenRequest({ grant_type: "refresh_token", refresh_token: open(row.refreshTokenEnc) });
    const next = nextTokenRow(row, res, Date.now(), seal);
    await save(next);
    return memory!.token;
  } catch (error) {
    // 400 invalid_grant: the user revoked access in Spotify. Drop the row so the UI offers "Koble til".
    if ((error as { status?: number }).status === 400) {
      await disconnect();
      throw new SpotifyNotConnected();
    }
    throw error;
  }
}

/** A valid access token: memory → database → refresh with the refresh token. */
export async function getAccessToken({ force = false } = {}): Promise<string> {
  if (!force && memory && isUsable(memory.expiresAt, Date.now())) return memory.token;
  inflight ??= loadOrRefresh(force).finally(() => {
    inflight = null;
  });
  return inflight;
}
