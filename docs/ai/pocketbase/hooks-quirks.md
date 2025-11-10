# PocketBase JavaScript Hooks: Quirks and Best Practices

This document captures learnings and quirks discovered while implementing PocketBase JavaScript hooks, particularly around rate limiting and middleware.

## Table of Contents

1. [Scoping Issues](#scoping-issues)
2. [Hook Types and When to Use Them](#hook-types-and-when-to-use-them)
3. [Shared State Management](#shared-state-management)
4. [Router Middleware vs Event Hooks](#router-middleware-vs-event-hooks)
5. [Common Pitfalls](#common-pitfalls)
6. [Best Practices](#best-practices)

---

## Scoping Issues

### Problem

PocketBase's JavaScript VM has **module-like scoping** that can prevent variables from being accessible across different scopes, particularly:

- **Top-level `const` variables** may not be accessible inside middleware functions
- **Top-level `var` variables** may not be accessible inside middleware functions
- **Function declarations** may not be accessible inside middleware closures

### Example: What Doesn't Work

```javascript
// ❌ This won't work - rateLimitStore won't be accessible in middleware
const rateLimitStore = new Map();

routerUse((e) => {
  // Error: rateLimitStore is not defined
  const attempts = rateLimitStore.get(key);
});
```

### Solution: Use `globalThis`

Use `globalThis` to store shared state that needs to be accessible across different scopes:

```javascript
// ✅ This works - store in globalThis
if (typeof globalThis.rateLimitStore === "undefined") {
  globalThis.rateLimitStore = new Map();
}

routerUse((e) => {
  // Access via globalThis
  const store = globalThis.rateLimitStore;
  const attempts = store.get(key);
});
```

### Alternative: Inline Everything

For simple cases, you can inline values directly in the middleware:

```javascript
routerUse((e) => {
  // ✅ Use literal values directly
  const maxAttempts = 5;
  const windowMs = 15 * 60 * 1000;
  
  // ✅ Create store inline if needed
  if (typeof globalThis.rateLimitStore === "undefined") {
    globalThis.rateLimitStore = new Map();
  }
  const store = globalThis.rateLimitStore;
});
```

---

## Hook Types and When to Use Them

### `onRecordAuthRequest` Hook

**Purpose**: Fires when authentication is requested for a collection.

**Limitation**: May not fire for all authentication methods (e.g., password authentication).

**When to Use**: 
- For authentication-related logic that needs to run before auth happens
- When you need access to the auth method, collection, and record

**Example**:
```javascript
onRecordAuthRequest((e) => {
  console.log(`Auth method: ${e.authMethod}`);
  console.log(`Collection: ${e.collection?.name}`);
  e.next();
}, "users");
```

**Note**: We found that `onRecordAuthRequest` did not fire for password authentication attempts in our testing. Use `routerUse` middleware instead for intercepting auth endpoints.

### `routerUse` Middleware

**Purpose**: Intercepts all HTTP requests before they reach route handlers.

**When to Use**:
- To intercept specific API endpoints (e.g., `/api/collections/users/auth-with-password`)
- For rate limiting, logging, or request modification
- When you need to check the request path and method

**Example**:
```javascript
routerUse((e) => {
  const path = e.request.url.path;
  const method = e.request.method;
  
  if (method === "POST" && path.includes("/api/collections/users/auth-with-password")) {
    // Rate limiting logic here
  }
  
  return e.next();
});
```

**Key Points**:
- Must return `e.next()` to continue the request chain
- Can throw errors to stop the request (e.g., `BadRequestError`)
- Has access to `e.request`, `e.response`, `e.remoteIP()`, `e.realIP()`

### `onRecordCreateRequest` Hook

**Purpose**: Fires when a record creation is requested via API.

**When to Use**:
- For validation or modification before record creation
- When you need access to the record data before it's saved

**Example**:
```javascript
onRecordCreateRequest((e) => {
  // Validate or modify e.record before save
  if (someCondition) {
    throw new BadRequestError("Invalid data");
  }
  e.next();
}, "users");
```

---

## Shared State Management

### Problem

When implementing rate limiting or other features that need to track state across requests, you need persistent storage that's accessible from middleware.

### Solution: Use `globalThis`

```javascript
// Initialize store in global scope
if (typeof globalThis.rateLimitStore === "undefined") {
  globalThis.rateLimitStore = new Map();
}

// Access in middleware
routerUse((e) => {
  if (typeof globalThis.rateLimitStore === "undefined") {
    globalThis.rateLimitStore = new Map();
  }
  const store = globalThis.rateLimitStore;
  // Use store...
});
```

### Important Notes

1. **Always check if undefined**: Check `typeof globalThis.rateLimitStore === "undefined"` before using it, as the hook file may be reloaded
2. **In-memory storage limitations**: `globalThis` storage is in-memory and will be lost on server restart
3. **Production considerations**: For production, consider using Redis or database storage instead of in-memory Maps

---

## Router Middleware vs Event Hooks

### Router Middleware (`routerUse`)

**Pros**:
- ✅ Intercepts all HTTP requests
- ✅ Can check request path and method
- ✅ Works for all endpoints, including auth endpoints
- ✅ Can modify request/response before processing

**Cons**:
- ❌ Runs for every request (need to filter by path/method)
- ❌ Less semantic than event hooks
- ❌ Scoping issues require `globalThis` for shared state

**Use When**:
- Intercepting specific API endpoints
- Rate limiting
- Request logging
- Authentication checks

### Event Hooks (`onRecordAuthRequest`, `onRecordCreateRequest`, etc.)

**Pros**:
- ✅ Semantic and clear purpose
- ✅ Only fires for relevant events
- ✅ Better access to record/collection data

**Cons**:
- ❌ May not fire for all scenarios (e.g., `onRecordAuthRequest` didn't fire for password auth)
- ❌ Less control over request/response
- ❌ Same scoping issues as middleware

**Use When**:
- Record-level operations
- Data validation/modification
- When you need semantic hooks

---

## Common Pitfalls

### 1. Scoping Issues

**Problem**: Variables defined at module level aren't accessible in middleware.

**Solution**: Use `globalThis` for shared state.

### 2. Hook Not Firing

**Problem**: `onRecordAuthRequest` didn't fire for password authentication.

**Solution**: Use `routerUse` middleware to intercept the auth endpoint directly.

### 3. Incorrect Hook Name

**Problem**: Used `onServe` or `onBeforeServe` which don't exist.

**Solution**: Use `routerUse` for middleware, or check PocketBase documentation for correct hook names.

### 4. Forgetting to Call `e.next()`

**Problem**: Middleware doesn't continue the request chain.

**Solution**: Always return `e.next()` in `routerUse` middleware (unless throwing an error).

### 5. Error Handling

**Problem**: Errors in middleware can silently fail.

**Solution**: Wrap middleware logic in try-catch and log errors:

```javascript
routerUse((e) => {
  try {
    // Your logic here
  } catch (err) {
    console.log(`Error in middleware: ${err.message || err}`);
    if (err instanceof BadRequestError) {
      throw err; // Re-throw expected errors
    }
    // Log unexpected errors but continue
  }
  return e.next();
});
```

---

## Best Practices

### 1. Use `globalThis` for Shared State

```javascript
// ✅ Good
if (typeof globalThis.myStore === "undefined") {
  globalThis.myStore = new Map();
}

// ❌ Bad
const myStore = new Map(); // Won't be accessible in middleware
```

### 2. Inline Simple Values

For constants used only in middleware, inline them:

```javascript
// ✅ Good - inline values
routerUse((e) => {
  const maxAttempts = 5;
  const windowMs = 15 * 60 * 1000;
});

// ❌ Bad - referencing module-level constants
const MAX_ATTEMPTS = 5;
routerUse((e) => {
  const attempts = MAX_ATTEMPTS; // May not be accessible
});
```

### 3. Always Check Path/Method in Middleware

```javascript
// ✅ Good - filter requests
routerUse((e) => {
  const path = e.request.url.path;
  const method = e.request.method;
  
  if (method === "POST" && path.includes("/api/collections/users/auth-with-password")) {
    // Only process relevant requests
  }
  
  return e.next();
});

// ❌ Bad - processes all requests
routerUse((e) => {
  // This runs for EVERY request
  doExpensiveOperation();
  return e.next();
});
```

### 4. Use Proper Error Types

```javascript
// ✅ Good - use PocketBase error types
throw new BadRequestError("Too many attempts");
throw new UnauthorizedError("Not authenticated");
throw new TooManyRequestsError("Rate limit exceeded");

// ❌ Bad - generic errors
throw new Error("Something went wrong");
```

### 5. Logging for Debugging

Add extensive logging when developing hooks:

```javascript
routerUse((e) => {
  console.log("[HOOK] Middleware triggered");
  console.log(`[HOOK] Path: ${e.request.url.path}`);
  console.log(`[HOOK] Method: ${e.request.method}`);
  console.log(`[HOOK] IP: ${e.remoteIP()}`);
  
  // Your logic...
  
  return e.next();
});
```

### 6. Initialize Stores Safely

Always check if stores exist before using them:

```javascript
// ✅ Good - safe initialization
if (typeof globalThis.rateLimitStore === "undefined") {
  globalThis.rateLimitStore = new Map();
}
const store = globalThis.rateLimitStore;

// ❌ Bad - assumes store exists
const store = globalThis.rateLimitStore; // May be undefined
```

---

## Example: Complete Rate Limiting Hook

Here's a complete example of a rate limiting hook that works correctly:

```javascript
/// <reference path="../pb_data/types.d.ts" />

/**
 * Rate limiting for authentication endpoints
 */

// Initialize store in globalThis
if (typeof globalThis.rateLimitStore === "undefined") {
  globalThis.rateLimitStore = new Map();
}

// Log when hook loads
console.log("[RATE_LIMIT] Hook file loaded - Rate limiting enabled");

/**
 * Rate limit login attempts using router middleware
 */
routerUse((e) => {
  const path = e.request.url.path;
  const method = e.request.method;
  
  // Only check rate limit for POST requests to auth endpoint
  if (method === "POST" && path.includes("/api/collections/users/auth-with-password")) {
    try {
      // Get client IP
      let ip;
      try {
        ip = e.realIP() || e.remoteIP();
      } catch (err) {
        ip = e.remoteIP();
      }
      
      // Rate limit configuration (inline to avoid scoping issues)
      const action = "login";
      const maxAttempts = 5;
      const windowMs = 15 * 60 * 1000; // 15 minutes
      const key = `${action}:${ip}`;
      const now = Date.now();

      // Ensure store exists
      if (typeof globalThis.rateLimitStore === "undefined") {
        globalThis.rateLimitStore = new Map();
      }
      const store = globalThis.rateLimitStore;

      // Get attempts for this IP
      let attempts = store.get(key) || [];
      
      // Remove expired attempts
      attempts = attempts.filter((timestamp) => now - timestamp < windowMs);
      
      console.log(`[RATE_LIMIT] ${action} attempts for ${ip}: ${attempts.length}/${maxAttempts}`);

      // Check if rate limit exceeded
      if (attempts.length >= maxAttempts) {
        console.log(`[RATE_LIMIT] Rate limit EXCEEDED for ${ip} (${action})`);
        throw new BadRequestError(
          "Too many login attempts. Please try again in 15 minutes."
        );
      }

      // Record this attempt
      attempts.push(now);
      store.set(key, attempts);
      console.log(`[RATE_LIMIT] Recorded attempt ${attempts.length}/${maxAttempts} for ${ip} (${action})`);
    } catch (err) {
      console.log(`[RATE_LIMIT] Error: ${err.message || err}`);
      // Re-throw if it's our BadRequestError
      if (err instanceof BadRequestError) {
        throw err;
      }
      // Log unexpected errors but continue
    }
  }
  
  return e.next();
});
```

---

## Key Takeaways

1. **Use `globalThis` for shared state** - Module-level variables aren't accessible in middleware
2. **Use `routerUse` for intercepting endpoints** - More reliable than `onRecordAuthRequest` for auth endpoints
3. **Inline simple values** - Avoid referencing module-level constants in middleware
4. **Always check if stores exist** - Hook files may be reloaded, so check `typeof globalThis.store === "undefined"`
5. **Filter requests in middleware** - Only process relevant requests to avoid performance issues
6. **Add logging** - Helps debug scoping and execution issues
7. **Use proper error types** - `BadRequestError`, `UnauthorizedError`, etc. for better error handling

---

## References

- [PocketBase JavaScript Routing Documentation](https://pocketbase.io/docs/js-routing/)
- [PocketBase JavaScript Event Hooks Documentation](https://pocketbase.io/docs/js-event-hooks/)
- [PocketBase JSVM Reference](https://pocketbase.io/jsvm/)



