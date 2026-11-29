import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

/**
 * Spotify connection for the household (one row, id "household").
 * Tokens are encrypted with TOKEN_ENCRYPTION_KEY (src/lib/crypto.ts) — never stored in plain text.
 */
export const spotifyAuth = pgTable("spotify_auth", {
  id: text("id").primaryKey(),
  refreshTokenEnc: text("refresh_token_enc").notNull(),
  accessTokenEnc: text("access_token_enc"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  scopes: text("scopes").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
