/**
 * JWT token utilities for auth token management
 */

/**
 * Decode the expiration time from a JWT token
 *
 * @param token - JWT token string
 * @returns Expiration timestamp in seconds since epoch, or null if invalid
 */
export function decodeJwtExp(token: string): number | null {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload?.exp ?? null;
  } catch {
    return null;
  }
}

/**
 * Calculate how many milliseconds until a token should be refreshed
 * Applies a skew buffer to refresh before actual expiry
 *
 * @param token - JWT token string
 * @param skewSeconds - Buffer time before expiry to refresh (default: 60s)
 * @returns Milliseconds until refresh should occur, 0 if already expired, or null if token invalid
 */
export function scheduleRefresh(
  token: string,
  skewSeconds = 60
): number | null {
  const exp = decodeJwtExp(token);
  if (!exp) {
    return null;
  }

  const ms = exp * 1000 - Date.now() - skewSeconds * 1000;
  return ms > 0 ? ms : 0;
}
