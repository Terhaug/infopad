/** Token response from accounts.spotify.com/api/token. */
export type TokenResponse = {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  scope?: string;
};

export type TokenRow = {
  refreshTokenEnc: string;
  accessTokenEnc: string;
  accessTokenExpiresAt: Date;
  scopes: string;
};

/**
 * What to store after a token response. Spotify may send a new refresh token (rotation):
 * then the new one replaces the old; otherwise the old one is kept. Everything is sealed
 * (encrypted) before it leaves this function.
 */
export function nextTokenRow(
  current: { refreshTokenEnc: string; scopes: string } | null,
  res: TokenResponse,
  now: number,
  seal: (plain: string) => string,
): TokenRow {
  const refreshTokenEnc = res.refresh_token ? seal(res.refresh_token) : current?.refreshTokenEnc;
  if (!refreshTokenEnc) throw new Error("Spotify sent no refresh token");
  return {
    refreshTokenEnc,
    accessTokenEnc: seal(res.access_token),
    accessTokenExpiresAt: new Date(now + res.expires_in * 1000),
    scopes: res.scope ?? current?.scopes ?? "",
  };
}

/** Access token is usable if it has more than `marginMs` left. */
export function isUsable(expiresAt: Date | null | undefined, now: number, marginMs = 60_000): boolean {
  return !!expiresAt && expiresAt.getTime() - now > marginMs;
}
