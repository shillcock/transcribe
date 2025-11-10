/**
 * Extracts the pathname from a redirect URL.
 * If the URL is a full URL (starts with http:// or https:// or //), extracts the pathname.
 * Otherwise, returns the URL as-is (assuming it's already a pathname).
 *
 * @param redirectTo - The redirect URL or pathname
 * @returns The pathname to navigate to
 */
export function extractRedirectPath(redirectTo: string): string {
  if (redirectTo.startsWith("http://") || redirectTo.startsWith("https://")) {
    return new URL(redirectTo).pathname;
  }
  if (redirectTo.startsWith("//")) {
    // Protocol-relative URLs need a protocol prefix to be parsed
    return new URL(`http:${redirectTo}`).pathname;
  }
  return redirectTo;
}
