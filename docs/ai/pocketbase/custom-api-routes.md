# PocketBase Custom API Routes - Complete Guide

**Read when:** Creating authenticated custom API endpoints in PocketBase hooks.

This guide documents the correct patterns for creating custom API routes with authentication, based on real implementation experience and official documentation.

---

## Table of Contents

1. [Quick Reference](#quick-reference)
2. [How Authentication Works](#how-authentication-works)
3. [routerAdd vs routerUse](#routeradd-vs-routeruse)
4. [Authentication Patterns](#authentication-patterns)
5. [Accessing Request Data](#accessing-request-data)
6. [Environment Variables](#environment-variables)
7. [File Organization](#file-organization)
8. [Testing Your Routes](#testing-your-routes)
9. [Common Pitfalls](#common-pitfalls)
10. [Working Examples](#working-examples)

---

## Quick Reference

### ✅ Correct Pattern for Authenticated Endpoints

```javascript
/// <reference path="../pb_data/types.d.ts" />

routerAdd(
  "POST",
  "/api/your-endpoint",
  (e) => {
    const user = e.auth;
    
    if (!user) {
      throw new UnauthorizedError("Authentication required");
    }
    
    // Your logic here
    const userId = user.id;
    const userEmail = user.get("email");
    
    return e.json(200, { success: true });
  },
  $apis.requireAuth("users")  // ✅ Middleware as final argument
);
```

### Required Biome Globals

Add these to `biome.jsonc`:

```json
{
  "javascript": {
    "globals": [
      "routerAdd",
      "routerUse",
      "$apis",
      "$app",
      "$http",
      "$os",
      "UnauthorizedError",
      "BadRequestError",
      "DynamicModel",
      "Record",
      "Collection",
      "migrate"
    ]
  }
}
```

---

## How Authentication Works

### Middleware Priority System

When you add `$apis.requireAuth()` to a route, PocketBase automatically:

1. **Loads the Authorization header** (middleware priority: -1020)
2. **Validates the token** against the database
3. **Populates `e.auth`** with the authenticated user record
4. **Returns 401** if validation fails (your handler never runs)
5. **Calls your handler** only if authentication succeeds

**Key Insight:** Your route handler only executes if authentication succeeded. If the token is invalid/missing, PocketBase returns 401 before your code runs.

### Authentication Flow Diagram

```
Client Request
    ↓
Authorization Header Present?
    ↓ No → 401 Unauthorized (handler not called)
    ↓ Yes
Token Valid?
    ↓ No → 401 Unauthorized (handler not called)
    ↓ Yes
Populate e.auth with user record
    ↓
Call Your Handler
    ↓
Return Response
```

---

## routerAdd vs routerUse

### When to Use `routerAdd`

**Use for:** Creating specific custom endpoints with exact paths.

```javascript
// ✅ Correct: Use routerAdd for custom API endpoints
routerAdd(
  "POST",
  "/api/plaid/create-link-token",
  (e) => {
    const user = e.auth;
    return e.json(200, { linkToken: "..." });
  },
  $apis.requireAuth("users")
);
```

**Benefits:**
- Clean, declarative syntax
- Automatic authentication middleware support
- No need to check paths or methods manually
- Works like Express.js routes

### When to Use `routerUse`

**Use for:** Middleware that runs on multiple routes (rate limiting, logging, headers).

```javascript
// ✅ Correct: Use routerUse for middleware
routerUse((e) => {
  let path = "";
  try {
    if (typeof e.request.url === "string") {
      path = e.request.url;
    } else if (e.request.url?.path) {
      path = e.request.url.path;
    }
  } catch (_err) {
    path = "";
  }

  // Only act on specific paths
  if (!path.includes("/api/collections/users/auth-with-password")) {
    return e.next();
  }

  // Your middleware logic here
  
  return e.next();  // ⚠️ Always call e.next()!
});
```

**Important:** Always call `e.next()` to pass control to the next handler!

### ❌ Common Mistake: Using routerUse for Single Endpoints

```javascript
// ❌ Don't do this - use routerAdd instead
routerUse((e) => {
  let path = "";
  // ... complex path parsing ...
  
  if (path !== "/api/plaid/create-link-token") {
    return e.next();
  }
  
  // Complex auth checking...
  const authHeader = e.request.header.get("Authorization");
  // ...manual token parsing...
  
  return e.json(200, { data: "..." });
});
```

---

## Authentication Patterns

### Accessing the Authenticated User

```javascript
routerAdd(
  "POST",
  "/api/user-data",
  (e) => {
    const user = e.auth;  // ✅ Set by $apis.requireAuth()
    
    // Access user properties
    const userId = user.id;
    const userEmail = user.get("email");
    const username = user.get("username");
    
    // Get custom fields
    const customField = user.get("customFieldName");
    
    // Check if superuser
    if (user.isSuperuser()) {
      // Admin logic
    }
    
    // Check if email verified
    if (user.verified()) {
      // Verified user logic
    }
    
    // Get user's collection
    const collection = user.collection();
    const collectionName = collection.name;
    
    return e.json(200, { userId, userEmail });
  },
  $apis.requireAuth("users")
);
```

### Authorization Header Format

**Both formats work** - PocketBase strips "Bearer " prefix automatically:

```javascript
// Frontend - Option 1 (bare token)
fetch('http://localhost:8090/api/endpoint', {
  headers: {
    'Authorization': pb.authStore.token,  // Just the token
  }
});

// Frontend - Option 2 (with Bearer prefix)
fetch('http://localhost:8090/api/endpoint', {
  headers: {
    'Authorization': `Bearer ${pb.authStore.token}`,  // Also works
  }
});
```

**PocketBase internally handles both formats** by stripping the "Bearer " prefix if present.

### Collection-Specific Authentication

```javascript
// Only allow "users" collection
routerAdd("POST", "/user-only", handler, $apis.requireAuth("users"));

// Allow multiple collections
routerAdd("POST", "/multi", handler, $apis.requireAuth("users", "customers"));

// Require superuser
routerAdd("POST", "/admin", handler, $apis.requireSuperuserAuth());

// Require guest (no auth)
routerAdd("POST", "/public", handler, $apis.requireGuestOnly());
```

### ❌ Wrong Ways to Access User

```javascript
// ❌ Don't use e.get("authRecord") - doesn't work with routerAdd
const authRecord = e.get("authRecord");  // undefined!

// ❌ Don't try to parse tokens manually
const token = e.request.header.get("Authorization").replace("Bearer ", "");
const user = $app.findAuthRecordByToken(token);  // This method doesn't exist!

// ✅ Correct - use e.auth
const user = e.auth;
```

---

## Accessing Request Data

### Using `e.requestInfo()` for Advanced Access

```javascript
routerAdd(
  "POST",
  "/api/advanced",
  (e) => {
    const info = e.requestInfo();
    
    // Access authenticated user
    const user = info.auth;
    
    // Access headers (normalized to lowercase with underscores)
    const customHeader = info.headers["x_custom_header"];
    const userAgent = info.headers["user_agent"];
    
    // Access query parameters
    const page = info.query["page"];
    const limit = info.query["limit"];
    
    // Access request body
    const bodyData = info.body;
    
    // Access method
    const method = info.method;
    
    return e.json(200, {
      user: user.get("email"),
      page: page,
      customHeader: customHeader,
    });
  },
  $apis.requireAuth("users")
);
```

**Important:** Headers are normalized to lowercase with underscores:
- `X-Custom-Header` → `x_custom_header`
- `Content-Type` → `content_type`

### Parsing Request Body with DynamicModel

```javascript
routerAdd(
  "POST",
  "/api/submit",
  (e) => {
    const user = e.auth;
    
    // Define expected fields
    const requestData = new DynamicModel({
      title: "",
      description: "",
      tags: [],
    });
    
    // Bind request body
    e.bind(requestData);
    
    // Validate
    if (!requestData.title) {
      throw new BadRequestError("title is required");
    }
    
    // Access fields
    const title = requestData.title;
    const description = requestData.description;
    
    return e.json(200, { title, description });
  },
  $apis.requireAuth("users")
);
```

---

## Environment Variables

### Problem: PocketBase Doesn't Load .env Automatically

```javascript
// ❌ This will be empty if .env isn't loaded
const clientId = $os.getenv("PLAID_CLIENT_ID");  // undefined!
```

### Solution: Custom Start Script

**Create `scripts/start-pocketbase.ts`:**

```typescript
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// Load .env file
const envPath = resolve(import.meta.dir, "../.env");
const envVars: Record<string, string> = {};

try {
  const envFile = readFileSync(envPath, "utf-8");
  for (const line of envFile.split("\n")) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith("#")) {
      const [key, ...valueParts] = trimmed.split("=");
      if (key && valueParts.length > 0) {
        envVars[key.trim()] = valueParts.join("=").trim();
      }
    }
  }
  console.log("✓ Loaded .env file");
  console.log(`  - PLAID_CLIENT_ID: ${envVars.PLAID_CLIENT_ID ? "✓" : "✗"}`);
  console.log(`  - PLAID_SECRET: ${envVars.PLAID_SECRET ? "✓" : "✗"}`);
} catch (error) {
  console.warn("⚠️  Could not load .env file:", error);
}

// Start PocketBase with environment variables
const pb = spawn(
  "./pb/bin/pocketbase",
  ["serve", "--dir=pb/pb_data", "--hooksDir=pb/pb_hooks", "--http=127.0.0.1:8090"],
  {
    env: { ...process.env, ...envVars },
    stdio: "inherit",
  }
);

pb.on("close", (code) => {
  process.exit(code || 0);
});

process.on("SIGINT", () => pb.kill("SIGINT"));
process.on("SIGTERM", () => pb.kill("SIGTERM"));
```

**Update `package.json`:**

```json
{
  "scripts": {
    "pb": "bun run scripts/start-pocketbase.ts"
  }
}
```

### Accessing Environment Variables in Hooks

```javascript
// ✅ Now this works
const clientId = $os.getenv("PLAID_CLIENT_ID");
const secret = $os.getenv("PLAID_SECRET");
const env = $os.getenv("PLAID_ENV") || "sandbox";
```

---

## File Organization

### ✅ Correct: Hooks in Root Directory

```
pb/
├── pb_hooks/
│   ├── plaid-create-link-token.pb.js    ✅
│   ├── plaid-exchange-token.pb.js       ✅
│   ├── plaid-get-accounts.pb.js         ✅
│   ├── auth-rate-limit.pb.js            ✅
│   └── security-headers.pb.js           ✅
```

### ❌ Wrong: Subdirectories Not Supported

```
pb/
├── pb_hooks/
│   └── plaid/                            ❌ Not loaded!
│       ├── create-link-token.pb.js
│       ├── exchange-token.pb.js
│       └── get-accounts.pb.js
```

**Important:** PocketBase only loads `.pb.js` files directly in `pb/pb_hooks/`, not in subdirectories.

### Auto-Reload Behavior

**PocketBase automatically restarts when hook files change** - you don't need to manually restart after editing hooks.

---

## Testing Your Routes

### Using curl

```bash
# 1. Authenticate and get token
TOKEN=$(curl -X POST http://localhost:8090/api/collections/users/auth-with-password \
  -H "Content-Type: application/json" \
  -d '{"identity":"test@example.com","password":"password123"}' \
  | jq -r '.token')

echo "Token: $TOKEN"

# 2. Call protected endpoint with token
curl -X POST http://localhost:8090/api/plaid/create-link-token \
  -H "Authorization: $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"data":"test"}' \
  | jq '.'

# 3. Test with Bearer prefix (also works)
curl -X POST http://localhost:8090/api/plaid/create-link-token \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  | jq '.'
```

### From Scripts (Bun/Node)

```typescript
import PocketBase from "pocketbase";

const pb = new PocketBase("http://127.0.0.1:8090");

async function testEndpoint() {
  // 1. Authenticate
  await pb.collection("users").authWithPassword(
    "test@example.com",
    "password123"
  );

  console.log("Authenticated:", pb.authStore.isValid);
  console.log("Token:", pb.authStore.token);

  // 2. Call custom endpoint (SDK auto-includes token)
  const response = await pb.send("/api/plaid/create-link-token", {
    method: "POST",
    body: { data: "test" },
  });

  console.log("Response:", response);
}

testEndpoint();
```

### From Frontend (React)

```typescript
import { useAuth } from "@/auth/use-auth";

function MyComponent() {
  const { pb } = useAuth();

  const callEndpoint = async () => {
    // Option 1: Using PocketBase SDK (recommended)
    const response = await pb.send("/api/plaid/create-link-token", {
      method: "POST",
      body: { userId: pb.authStore.model?.id },
    });

    // Option 2: Using fetch with manual header
    const response2 = await fetch("http://127.0.0.1:8090/api/plaid/create-link-token", {
      method: "POST",
      headers: {
        Authorization: pb.authStore.token,  // SDK handles this
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ userId: pb.authStore.model?.id }),
    });

    return response;
  };

  return <button onClick={callEndpoint}>Call API</button>;
}
```

---

## Common Pitfalls

### 1. Wrong Parameter Name

```javascript
// ❌ Wrong
routerUse((c) => {  // Should be 'e' not 'c'
  return c.next();
});

// ✅ Correct
routerUse((e) => {
  return e.next();
});
```

### 2. Forgetting to Call e.next()

```javascript
// ❌ Wrong - breaks request chain
routerUse((e) => {
  if (condition) {
    // Do something
  }
  // Missing e.next()!
});

// ✅ Correct
routerUse((e) => {
  if (condition) {
    // Do something
  }
  return e.next();
});
```

### 3. Using Wrong Middleware Syntax

```javascript
// ❌ Wrong - this syntax doesn't work
routerUse((next) => {
  return (e) => {
    return next(e);
  };
});

// ✅ Correct
routerUse((e) => {
  return e.next();
});
```

### 4. Forgetting Authentication Middleware

```javascript
// ❌ Wrong - e.auth will be undefined
routerAdd("POST", "/api/endpoint", (e) => {
  const user = e.auth;  // undefined!
  return e.json(200, { userId: user.id });
});

// ✅ Correct - middleware sets e.auth
routerAdd("POST", "/api/endpoint", (e) => {
  const user = e.auth;  // ✅ Set by middleware
  return e.json(200, { userId: user.id });
}, $apis.requireAuth("users"));
```

### 5. Parsing Request Body Incorrectly

```javascript
// ❌ Wrong - complex manual parsing
const body = e.request.body;
const json = JSON.parse(toString(body));

// ✅ Correct - use DynamicModel
const requestData = new DynamicModel({
  public_token: "",
  item_id: "",
});
e.bind(requestData);

const publicToken = requestData.public_token;
```

### 6. Common "Unauthorized" Error Causes

**Problem: Getting 401 errors despite sending the token**

1. **Token expired**: Tokens expire after a period. Refresh using `pb.collection('users').authRefresh()`
2. **Wrong collection**: Token is for "customers" but endpoint requires `$apis.requireAuth("users")`
3. **Token not sent**: Check that `Authorization` header is actually being sent
4. **Invalid token format**: Make sure you're sending the actual token value
5. **User deleted/disabled**: The auth record no longer exists or is disabled

**Debug Steps:**
```javascript
// In your hook
routerAdd("POST", "/api/debug", (e) => {
  const info = e.requestInfo();
  
  console.log("Headers:", JSON.stringify(info.headers));
  console.log("Auth record:", e.auth);
  
  if (!e.auth) {
    throw new UnauthorizedError("No auth record found");
  }
  
  return e.json(200, { userId: e.auth.id });
}, $apis.requireAuth());
```

---

## Working Examples

### Example 1: Simple Authenticated Endpoint

```javascript
/// <reference path="../pb_data/types.d.ts" />

routerAdd(
  "GET",
  "/api/user/profile",
  (e) => {
    const user = e.auth;
    
    if (!user) {
      throw new UnauthorizedError("Authentication required");
    }
    
    return e.json(200, {
      id: user.id,
      email: user.get("email"),
      username: user.get("username"),
      verified: user.verified(),
      isSuperuser: user.isSuperuser(),
    });
  },
  $apis.requireAuth("users")
);
```

### Example 2: POST with Request Body

```javascript
/// <reference path="../pb_data/types.d.ts" />

routerAdd(
  "POST",
  "/api/items/create",
  (e) => {
    const user = e.auth;
    
    if (!user) {
      throw new UnauthorizedError("Authentication required");
    }
    
    // Parse request body
    const requestData = new DynamicModel({
      name: "",
      description: "",
    });
    e.bind(requestData);
    
    // Validate
    if (!requestData.name) {
      throw new BadRequestError("Name is required");
    }
    
    // Create record
    const collection = $app.findCollectionByNameOrId("items");
    const record = new Record(collection, {
      user: user.id,
      name: requestData.name,
      description: requestData.description,
    });
    $app.save(record);
    
    return e.json(200, {
      id: record.id,
      name: record.get("name"),
    });
  },
  $apis.requireAuth("users")
);
```

### Example 3: External API Call with Environment Variables

```javascript
/// <reference path="../pb_data/types.d.ts" />

routerAdd(
  "POST",
  "/api/plaid/create-link-token",
  (e) => {
    const user = e.auth;
    
    if (!user) {
      throw new UnauthorizedError("Authentication required");
    }
    
    // Get environment variables
    const plaidEnv = $os.getenv("PLAID_ENV") || "sandbox";
    const plaidUrl = 
      plaidEnv === "production" ? "https://production.plaid.com" :
      plaidEnv === "development" ? "https://development.plaid.com" :
      "https://sandbox.plaid.com";
    
    // Call external API
    const response = $http.send({
      url: `${plaidUrl}/link/token/create`,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: $os.getenv("PLAID_CLIENT_ID"),
        secret: $os.getenv("PLAID_SECRET"),
        user: { client_user_id: user.id },
        client_name: "Insight Finance",
        products: ["transactions"],
        country_codes: ["US"],
        language: "en",
      }),
    });
    
    if (response.statusCode !== 200) {
      console.error("Plaid API error:", response.raw);
      throw new BadRequestError("Failed to create link token");
    }
    
    return e.json(200, JSON.parse(response.raw));
  },
  $apis.requireAuth("users")
);
```

### Example 4: Using requestInfo() for Advanced Access

```javascript
/// <reference path="../pb_data/types.d.ts" />

routerAdd(
  "POST",
  "/api/analytics/track",
  (e) => {
    const info = e.requestInfo();
    const user = info.auth;
    
    if (!user) {
      throw new UnauthorizedError("Authentication required");
    }
    
    // Access headers
    const userAgent = info.headers["user_agent"];
    const customTrackingId = info.headers["x_tracking_id"];
    
    // Access query params
    const source = info.query["source"] || "unknown";
    
    // Parse body
    const requestData = new DynamicModel({
      event: "",
      properties: {},
    });
    e.bind(requestData);
    
    // Store analytics event
    const collection = $app.findCollectionByNameOrId("analytics");
    const record = new Record(collection, {
      user: user.id,
      event: requestData.event,
      properties: JSON.stringify(requestData.properties),
      userAgent: userAgent,
      source: source,
      trackingId: customTrackingId,
    });
    $app.save(record);
    
    return e.json(200, { success: true });
  },
  $apis.requireAuth("users")
);
```

### Example 5: Rate Limiting Middleware

```javascript
/// <reference path="../pb_data/types.d.ts" />

// Initialize rate limit store
if (typeof globalThis.rateLimitStore === "undefined") {
  globalThis.rateLimitStore = new Map();
}

routerUse((e) => {
  // Parse path
  let path = "";
  try {
    if (typeof e.request.url === "string") {
      path = e.request.url;
    } else if (e.request.url?.path) {
      path = e.request.url.path;
    }
  } catch (_err) {
    path = "";
  }

  // Only rate limit specific endpoints
  if (!path.includes("/api/auth/login")) {
    return e.next();
  }

  // Get client IP
  let ip;
  try {
    ip = e.realIP() || e.remoteIP();
  } catch (_err) {
    ip = e.remoteIP();
  }

  const maxAttempts = 5;
  const windowMs = 15 * 60 * 1000; // 15 minutes
  const key = `login:${ip}`;
  const now = Date.now();

  const store = globalThis.rateLimitStore;
  let attempts = store.get(key) || [];

  // Remove expired attempts
  attempts = attempts.filter((timestamp) => now - timestamp < windowMs);

  // Check rate limit
  if (attempts.length >= maxAttempts) {
    throw new BadRequestError("Too many attempts. Try again later.");
  }

  // Record this attempt
  attempts.push(now);
  store.set(key, attempts);

  return e.next();
});
```

---

## Key Takeaways

1. **Use `routerAdd` for custom endpoints**, `routerUse` for middleware
2. **Access authenticated user via `e.auth`** (set by `$apis.requireAuth()`)
3. **Both Authorization header formats work**: bare token or `Bearer ${token}`
4. **Middleware runs at priority -1020** - validates before your handler executes
5. **Environment variables must be loaded explicitly** - create a custom start script
6. **Hooks must be in `pb/pb_hooks/` root directory** - subdirectories don't work
7. **PocketBase auto-restarts when hooks change** - no manual restart needed
8. **Use `e.requestInfo()`** for advanced access to headers, query params, body
9. **Add all PocketBase globals to `biome.jsonc`** to avoid linting errors
10. **Always validate and sanitize input** from request bodies

---

## Related Documentation

- [PocketBase Hooks Quirks](./hooks-quirks.md) - Advanced patterns and gotchas
- [PocketBase JavaScript Guide](./js-guide.md) - Schema and migration patterns
- [PocketBase TypeScript Guide](./typescript.md) - Type-safe PocketBase usage
- [Official: JavaScript Routing](https://pocketbase.io/docs/js-routing/) - PocketBase docs
- [Official: JSVM Reference](https://pocketbase.io/jsvm/) - Complete API reference
