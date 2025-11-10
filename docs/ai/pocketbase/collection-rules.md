# PocketBase Collection Rules Configuration

This document outlines the recommended collection rules for the authentication system.

---

## Users Collection Rules

The `users` collection is an auth collection that stores user accounts. Configure the following rules in the PocketBase Admin UI at `http://127.0.0.1:8090/_/`.

### Recommended Rules

**List Rule** (who can list/query users):
```
@request.auth.id != ''
```
- Only authenticated users can list user records
- Prevents public enumeration of users
- Can be made more restrictive: `@request.auth.verified = true` or admin-only

**View Rule** (who can view individual user records):
```
id = @request.auth.id
```
- Users can only view their own record
- Prevents users from accessing other users' data
- Admin override: `id = @request.auth.id || @request.auth.role = 'admin'`

**Create Rule** (who can create new users):
```
""
```
- Empty string (`""`) = public registration allowed
- Use `null` to disable public registration (admin-only)
- Current implementation requires public registration for the register form

**Update Rule** (who can update user records):
```
id = @request.auth.id
```
- Users can only update their own record
- Prevents users from modifying other users' accounts
- Can add field restrictions: `id = @request.auth.id && @request.data.role:isset = false`

**Delete Rule** (who can delete users):
```
id = @request.auth.id
```
- Users can delete their own account
- Alternative: `null` (no one can delete, admin only via API)
- Alternative: `@request.auth.role = 'admin'` (admin only)

---

## Rule Syntax Reference

### Common Patterns

**Check if authenticated:**
```
@request.auth.id != ''
```

**Check specific user:**
```
id = @request.auth.id
```

**Check email verification:**
```
@request.auth.verified = true
```

**Check role (if you add roles):**
```
@request.auth.role = 'admin'
@request.auth.role ?= 'moderator'  // role contains value (for multi-select)
```

**Combine conditions:**
```
@request.auth.id != '' && @request.auth.verified = true
```

**Owner or admin:**
```
author = @request.auth.id || @request.auth.role = 'admin'
```

---

## How to Apply Rules

### Via Admin UI

1. Start PocketBase: `bun run pb`
2. Open Admin UI: http://127.0.0.1:8090/_/
3. Login with your admin credentials
4. Navigate to **Collections** → **users**
5. Click **API Rules** tab
6. Enter the rules for each operation (List, View, Create, Update, Delete)
7. Click **Save** to apply

### Via Migration (Programmatic)

You can also set rules programmatically in a migration:

```javascript
// pb_migrations/XXXXXX_configure_users_rules.js

migrate((app) => {
  const users = app.findCollectionByNameOrId("users")

  users.listRule = "@request.auth.id != ''"
  users.viewRule = "id = @request.auth.id"
  users.createRule = ""  // public registration
  users.updateRule = "id = @request.auth.id"
  users.deleteRule = "id = @request.auth.id"

  app.save(users)
}, (app) => {
  const users = app.findCollectionByNameOrId("users")

  // Rollback to previous rules or null
  users.listRule = null
  users.viewRule = null
  users.createRule = null
  users.updateRule = null
  users.deleteRule = null

  app.save(users)
})
```

---

## Security Best Practices

### 1. Principle of Least Privilege
- Only grant the minimum permissions needed
- Default to `null` (no access) and explicitly allow what's needed
- Restrict list operations to prevent enumeration

### 2. Verify Email Addresses
- Enable email verification in the users collection settings
- Add verification checks to rules: `@request.auth.verified = true`

### 3. Protect Sensitive Fields
- Use `@request.data.fieldname:isset = false` to prevent field updates
- Example: Prevent role changes: `id = @request.auth.id && @request.data.role:isset = false`

### 4. Audit Logs
- Enable PocketBase logs to track access patterns
- Monitor for suspicious activity (many failed login attempts, etc.)

### 5. Rate Limiting
- Configure rate limiting in PocketBase settings
- Protect registration and login endpoints from brute force

---

## Current Implementation Status

### Users Collection
- ✅ Collection exists (auth type)
- ✅ Email field configured
- ✅ Password authentication enabled
- ⏳ **Rules need to be configured** - See "Recommended Rules" above

### Next Steps
1. Open PocketBase Admin UI: http://127.0.0.1:8090/_/
2. Navigate to Collections → users → API Rules
3. Apply the recommended rules above
4. Test the rules by:
   - Trying to access `/dashboard` without login (should redirect)
   - Logging in and accessing protected routes (should work)
   - Trying to query other users via API (should fail)

---

## Testing Collection Rules

Use the PocketBase JavaScript SDK to test rules:

```typescript
import { pb } from './lib/pb/client'

// Should fail - not authenticated
try {
  const users = await pb.collection('users').getList()
  console.log('ERROR: Should have been denied')
} catch (e) {
  console.log('✓ Correctly denied unauthenticated access')
}

// Login first
await pb.collection('users').authWithPassword('test@example.com', 'password')

// Should succeed - can list users when authenticated
const users = await pb.collection('users').getList()
console.log('✓ Can list users when authenticated')

// Should succeed - can view own record
const me = await pb.collection('users').getOne(pb.authStore.record.id)
console.log('✓ Can view own record')

// Should fail - cannot view other users
try {
  const other = await pb.collection('users').getOne('OTHER_USER_ID')
  console.log('ERROR: Should have been denied')
} catch (e) {
  console.log('✓ Correctly denied viewing other users')
}
```

---

## Additional Collections (Future)

If you add more collections, apply similar rule patterns:

### Posts Collection Example
```
List: status = 'published' || author = @request.auth.id
View: status = 'published' || author = @request.auth.id
Create: author = @request.auth.id
Update: author = @request.auth.id
Delete: author = @request.auth.id || @request.auth.role = 'admin'
```

### Comments Collection Example
```
List: post.status = 'published'
View: post.status = 'published'
Create: @request.auth.id != ''
Update: author = @request.auth.id
Delete: author = @request.auth.id || @request.auth.role = 'admin'
```

---

## Resources

- [PocketBase Rules Documentation](https://pocketbase.io/docs/manage-collections/#rules)
- [PocketBase Filter Syntax](https://pocketbase.io/docs/api-rules-and-filters/)
- [PocketBase Admin UI](http://127.0.0.1:8090/_/)
