/// <reference path="../pb_data/types.d.ts" />

/**
 * Rate limiting for authentication endpoints
 *
 * Prevents brute force attacks by limiting login/register attempts
 * from the same IP address.
 *
 * Configuration:
 * - Max 5 login attempts per IP per 15 minutes
 * - Max 3 registration attempts per IP per hour
 */

const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const REGISTER_WINDOW_MS = 60 * 60 * 1000; // 1 hour

// In-memory store for rate limiting
// In production, consider using Redis or database
// Store in global object to ensure it's accessible in middleware
if (typeof globalThis.rateLimitStore === "undefined") {
  globalThis.rateLimitStore = new Map();
}

/**
 * Rate limit login attempts using router middleware
 * Intercepts POST requests to /api/collections/users/auth-with-password
 */
routerUse((e) => {
  // Get path - handle both URL object and string formats
  let path = "";
  try {
    if (typeof e.request.url === "string") {
      path = e.request.url;
    } else if (e.request.url?.path) {
      path = e.request.url.path;
    } else if (e.request.url?.pathname) {
      path = e.request.url.pathname;
    } else {
      path = String(e.request.url || "");
    }
  } catch (_err) {
    path = "";
  }

  const method = e.request.method;

  // Only check rate limit for POST requests to auth-with-password endpoint
  // Match both full path and pathname formats
  const isAuthEndpoint =
    path.includes("/api/collections/users/auth-with-password") ||
    path.includes("auth-with-password");

  if (method === "POST" && isAuthEndpoint) {
    try {
      // Get client IP inline to avoid scoping issues
      let ip;
      try {
        ip = e.realIP() || e.remoteIP();
      } catch (_err) {
        ip = e.remoteIP();
      }

      // Rate limit configuration (inline to avoid scoping issues)
      const action = "login";
      const maxAttempts = 5; // LOGIN_RATE_LIMIT
      const windowMs = 15 * 60 * 1000; // 15 minutes - LOGIN_WINDOW_MS
      const key = `${action}:${ip}`;
      const now = Date.now();

      // Ensure store exists
      if (typeof globalThis.rateLimitStore === "undefined") {
        globalThis.rateLimitStore = new Map();
      }
      const store = globalThis.rateLimitStore;

      let attempts = store.get(key) || [];

      // Remove expired attempts
      attempts = attempts.filter((timestamp) => now - timestamp < windowMs);

      // Check if rate limit would be exceeded AFTER recording this attempt
      if (attempts.length >= maxAttempts) {
        console.warn(
          `[RATE_LIMIT] Rate limit exceeded for login from IP ${ip} - ${attempts.length} attempts in ${windowMs / 1000 / 60} minutes`
        );
        throw new BadRequestError(
          "Too many login attempts. Please try again in 15 minutes."
        );
      }

      // Record this attempt (counts all attempts, including failed ones)
      attempts.push(now);
      store.set(key, attempts);
    } catch (err) {
      // Re-throw if it's our BadRequestError, otherwise allow request to continue
      if (err instanceof BadRequestError) {
        throw err;
      }
    }
  }

  return e.next();
});

/**
 * Rate limit registration attempts using router middleware
 * Intercepts POST requests to /api/collections/users/records
 */
routerUse((e) => {
  // Get path - handle both URL object and string formats
  let path = "";
  try {
    if (typeof e.request.url === "string") {
      path = e.request.url;
    } else if (e.request.url?.path) {
      path = e.request.url.path;
    } else if (e.request.url?.pathname) {
      path = e.request.url.pathname;
    } else {
      path = String(e.request.url || "");
    }
  } catch (_err) {
    path = "";
  }

  const method = e.request.method;

  // Only check rate limit for POST requests to users collection records endpoint
  // This catches registration attempts
  const isRegistrationEndpoint =
    (path.includes("/api/collections/users/records") ||
      path.includes("/api/collections/users")) &&
    method === "POST" &&
    !path.includes("auth-with-password"); // Exclude login endpoint

  if (isRegistrationEndpoint) {
    try {
      // Get client IP inline to avoid scoping issues
      let ip;
      try {
        ip = e.realIP() || e.remoteIP();
      } catch (_err) {
        ip = e.remoteIP();
      }

      // Rate limit configuration (inline to avoid scoping issues)
      const action = "register";
      const maxAttempts = 3; // REGISTER_RATE_LIMIT
      const windowMs = 60 * 60 * 1000; // 1 hour - REGISTER_WINDOW_MS
      const key = `${action}:${ip}`;
      const now = Date.now();

      // Ensure store exists
      if (typeof globalThis.rateLimitStore === "undefined") {
        globalThis.rateLimitStore = new Map();
      }
      const store = globalThis.rateLimitStore;

      let attempts = store.get(key) || [];

      // Remove expired attempts
      attempts = attempts.filter((timestamp) => now - timestamp < windowMs);

      // Check if rate limit would be exceeded AFTER recording this attempt
      if (attempts.length >= maxAttempts) {
        console.warn(
          `[RATE_LIMIT] Rate limit exceeded for registration from IP ${ip} - ${attempts.length} attempts in ${windowMs / 1000 / 60 / 60} hours`
        );
        throw new BadRequestError(
          "Too many registration attempts. Please try again later."
        );
      }

      // Record this attempt (counts all attempts, including failed ones)
      attempts.push(now);
      store.set(key, attempts);
    } catch (err) {
      // Re-throw if it's our BadRequestError, otherwise allow request to continue
      if (err instanceof BadRequestError) {
        throw err;
      }
    }
  }

  return e.next();
});

/**
 * Clean up old rate limit entries periodically (every hour)
 */
cronAdd("cleanup-rate-limits", "0 * * * *", () => {
  const now = Date.now();
  const maxWindow = Math.max(LOGIN_WINDOW_MS, REGISTER_WINDOW_MS);

  // Use globalThis.rateLimitStore to ensure it's accessible
  if (typeof globalThis.rateLimitStore === "undefined") {
    globalThis.rateLimitStore = new Map();
  }
  const store = globalThis.rateLimitStore;

  for (const [key, attempts] of store.entries()) {
    const validAttempts = attempts.filter(
      (timestamp) => now - timestamp < maxWindow
    );

    if (validAttempts.length === 0) {
      store.delete(key);
    } else {
      store.set(key, validAttempts);
    }
  }
});
