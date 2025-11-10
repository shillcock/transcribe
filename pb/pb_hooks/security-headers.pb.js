/// <reference path="../pb_data/types.d.ts" />

/**
 * Security headers middleware
 *
 * Adds important security headers to all responses:
 * - Content Security Policy (CSP)
 * - X-Frame-Options (clickjacking protection)
 * - X-Content-Type-Options (MIME type sniffing protection)
 * - Referrer-Policy
 * - Permissions-Policy
 */

routerUse((e) => {
  // Content Security Policy
  // Adjust based on your needs (e.g., if using external CDNs)
  e.response
    .header()
    .set(
      "Content-Security-Policy",
      "default-src 'self'; " +
        "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
        "style-src 'self' 'unsafe-inline'; " +
        "img-src 'self' data: https:; " +
        "font-src 'self' data:; " +
        "connect-src 'self'; " +
        "frame-ancestors 'none';"
    );

  // Prevent clickjacking
  e.response.header().set("X-Frame-Options", "DENY");

  // Prevent MIME type sniffing
  e.response.header().set("X-Content-Type-Options", "nosniff");

  // Referrer policy
  e.response.header().set("Referrer-Policy", "strict-origin-when-cross-origin");

  // Permissions policy (disable unnecessary features)
  e.response
    .header()
    .set("Permissions-Policy", "geolocation=(), microphone=(), camera=()");

  // Strict Transport Security (HSTS) - only in production with HTTPS
  const isProduction = $os.getenv("APP_ENV") === "production";
  if (isProduction) {
    e.response
      .header()
      .set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }

  return e.next();
});
