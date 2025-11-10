# PocketBase Migrations Guide

> **Critical**: See [Field Definition Syntax](#field-definition-syntax-critical) below for the correct way to define fields in migrations (v0.23+)

## How Migrations Work

PocketBase migrations are **automatically applied** when the server starts. No manual intervention needed!

### Automatic Application
- ✅ Migrations in `pb_migrations/` run automatically on `bun run pb`
- ✅ Each migration runs **only once** (tracked in internal `_migrations` table)
- ✅ Migrations are applied in chronological order (by filename timestamp)
- ✅ If a migration fails, PocketBase won't start

### Migration Files
```
pb_migrations/
└── 1762664827_configure_users_auth_rules.js  ← Applied automatically!
```

---

## Package.json Scripts

### Daily Development (Automatic)
```bash
bun run pb                  # Start PocketBase (migrations auto-apply)
```

### Migration Management (Manual - when needed)
```bash
# Create a new migration
bun run pb:migrate:create "your_migration_name"

# Force apply pending migrations (usually not needed)
bun run pb:migrate:up

# Rollback last migration
bun run pb:migrate:down

# View migration status
bun run pb:migrate:status
```

### Database Management
```bash
# Fresh start (destroys all data!)
bun run pb/scripts/dev-reset.ts   # Delete db
bun run pb:setup                   # Create admin
bun run pb                         # Start (migrations auto-apply)
```

---

## Example: Our Auth Rules Migration

**File**: `pb_migrations/1762664827_configure_users_auth_rules.js`

**What it does:**
- Sets List rule: `@request.auth.id != ''`
- Sets View rule: `id = @request.auth.id`
- Sets Create rule: `""` (public registration)
- Sets Update rule: `id = @request.auth.id`
- Sets Delete rule: `id = @request.auth.id`

**When it ran:**
```
2025/11/08 21:12:54 ✅ Users collection auth rules configured successfully
```

**How to verify it worked:**
```bash
bun run scripts/verify-rules.ts         # Check current rules (needs admin)
bun run scripts/test-collection-rules.ts # Test rules in action
```

---

## Creating New Migrations

### Step 1: Create migration file
```bash
bun run pb:migrate:create "add_posts_collection"
```

This creates: `pb_migrations/TIMESTAMP_add_posts_collection.js`

### Step 2: Edit the migration
```javascript
/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  // Your up migration
  const posts = new Collection({
    type: "base",
    name: "posts",
    fields: [
      new TextField({ name: "title", required: true }),
      new EditorField({ name: "content", required: true }),
    ]
  })
  app.save(posts)
}, (app) => {
  // Your down migration (rollback)
  app.delete(app.findCollectionByNameOrId("posts"))
})
```

### Step 3: Restart PocketBase
```bash
# Stop current instance (Ctrl+C)
bun run pb  # Migration auto-applies!
```

### Step 4: Regenerate types (if schema changed)
```bash
bun run pb:typegen
```

---

## Migration Best Practices

1. **Always include rollback**: The second function in `migrate()` is for rollback
2. **Test locally first**: Use `dev-reset` + `pb:setup` + `pb` to test fresh
3. **One logical change per migration**: Don't combine unrelated changes
4. **Add console.log**: Help debug in production: `console.log("✅ Migration xyz complete")`
5. **Commit migrations to git**: They're part of your infrastructure code

---

## Common Scenarios

### Scenario: Fresh Install
```bash
# Clone repo
git clone <repo>
cd pocketbase-full-stack

# Setup
bun install
bun run pb:download  # Download PocketBase binary
bun run pb:setup     # Create admin user
bun run pb           # Start (migrations auto-apply!)
```

### Scenario: Pull New Migrations
```bash
git pull
# Migrations auto-apply next time you start:
bun run pb
```

### Scenario: Rollback Last Migration
```bash
# Stop PocketBase (Ctrl+C)
bun run pb:migrate:down  # Rollback last migration
bun run pb               # Restart
```

### Scenario: Something Went Wrong
```bash
# Nuclear option - fresh start
pkill -f pocketbase
bun run pb/scripts/dev-reset.ts
bun run pb:setup
bun run pb
```

---

## Testing Migrations

Always test migrations before deploying:

```bash
# 1. Reset dev db
bun run pb/scripts/dev-reset.ts
bun run pb:setup

# 2. Start with migrations
bun run pb

# 3. Verify with admin
bun run scripts/verify-rules.ts

# 4. Test functionality
bun run scripts/test-collection-rules.ts

# 5. Test the app
bun run dev  # Open browser, test auth flow
```

---

## FAQ

**Q: Do migrations run on every PocketBase start?**  
A: No, each migration runs **only once**. PocketBase tracks applied migrations internally.

**Q: How do I know if a migration ran?**  
A: Check the console output when starting PocketBase. Your `console.log()` messages will appear.

**Q: What if a migration fails?**  
A: PocketBase won't start. Fix the migration and restart.

**Q: Can I edit a migration after it's applied?**  
A: No! Once applied, it's in the database history. Create a new migration instead.

**Q: Do I need to manually run migrations in production?**  
A: No! Just deploy the `pb_migrations/` folder and start PocketBase. They auto-apply.

**Q: How do I undo a migration?**  
A: Use `bun run pb:migrate:down` to run the rollback function.

---

---

## Field Definition Syntax (CRITICAL)

### PocketBase v0.23+ (Current Version)

**The most common migration mistake**: Using class constructors like `new TextField()` or nesting properties in `options`.

In PocketBase v0.23+, fields are defined as **plain JSON objects** with properties **directly on the field object**.

### ✅ CORRECT Syntax (v0.23+)

```javascript
migrate((app) => {
  const collection = new Collection({
    name: "plaid_items",
    type: "base",
    system: false,
    fields: [  // ← Use "fields" array
      {
        name: "item_id",
        type: "text",
        required: true,
        system: false,
        max: 255,  // ← Properties directly on object
      },
      {
        name: "status",
        type: "select",
        required: false,
        system: false,
        values: ["active", "error", "disconnected"],  // ← Direct property
        maxSelect: 1,  // ← Direct property
      },
      {
        name: "user",
        type: "relation",
        required: true,
        system: false,
        collectionId: "_pb_users_auth_",  // ← Direct property
        cascadeDelete: true,  // ← Direct property
        minSelect: 1,
        maxSelect: 1,
      },
      {
        name: "balance",
        type: "number",
        required: false,
        system: false,
        min: 0,  // ← Direct property
        max: null,
      },
      {
        name: "is_active",
        type: "bool",
        required: false,
        system: false,
      },
    ],
  });
  
  app.save(collection);
}, (app) => {
  app.delete(app.findCollectionByNameOrId("plaid_items"));
});
```

### ❌ WRONG Syntax (Will Create Empty Collections)

```javascript
// DON'T DO THIS - These approaches create collections with NO fields:

// Wrong #1: Using class constructors
fields: [
  new TextField({ name: "title", required: true }),  // ❌ Won't work
  new SelectField({ name: "status", values: [...] }), // ❌ Won't work
]

// Wrong #2: Using "schema" instead of "fields"
schema: [  // ❌ Wrong property name
  { name: "title", type: "text" }
]

// Wrong #3: Nesting in "options" (old v0.22 syntax)
fields: [
  {
    name: "status",
    type: "select",
    options: {  // ❌ No "options" in v0.23+
      values: ["draft", "published"],
      maxSelect: 1,
    }
  }
]
```

### Field Type Reference

#### Text Field
```javascript
{
  name: "field_name",
  type: "text",
  required: false,
  system: false,
  presentable: false,  // Show in record display
  hidden: false,       // Hide in API responses
  min: 0,              // Min length (0 = no limit)
  max: 0,              // Max length (0 = no limit)
  pattern: "",         // Regex validation (e.g., "^[A-Z]{3}$")
  autogeneratePattern: "",  // e.g., "[a-z0-9]{15}"
}
```

#### Relation Field
```javascript
{
  name: "user",
  type: "relation",
  required: true,
  system: false,
  collectionId: "_pb_users_auth_",  // ⚠️ Must use ID, not name
  cascadeDelete: true,   // Delete this record if related record deleted
  minSelect: 1,          // Minimum number of selections
  maxSelect: 1,          // 1 = single, >1 = multiple
}
```

**Finding Collection IDs for Relations:**
```javascript
migrate((app) => {
  // Get the target collection ID
  const usersCollection = app.findCollectionByNameOrId("users");
  
  const posts = new Collection({
    name: "posts",
    type: "base",
    fields: [
      {
        name: "author",
        type: "relation",
        collectionId: usersCollection.id,  // Use the ID
        maxSelect: 1,
      },
    ],
  });
  
  app.save(posts);
});
```

#### Select Field
```javascript
{
  name: "status",
  type: "select",
  required: true,
  system: false,
  values: ["draft", "published", "archived"],  // Array of options
  maxSelect: 1,  // 1 = single select, >1 = multi-select
}
```

#### Number Field
```javascript
{
  name: "price",
  type: "number",
  required: false,
  system: false,
  min: 0,        // Minimum value (null = no limit)
  max: null,     // Maximum value (null = no limit)
  onlyInt: false,  // true = integers only, false = allow decimals
}
```

#### Bool Field
```javascript
{
  name: "is_active",
  type: "bool",
  required: false,
  system: false,
}
```

#### Date Field
```javascript
{
  name: "published_at",
  type: "date",
  required: false,
  system: false,
  min: "",  // ISO 8601 date string or ""
  max: "",  // ISO 8601 date string or ""
}
```

### Alternative: Field Constructor Approach

You can also use Field constructors with `.add()`:

```javascript
migrate((app) => {
  const collection = new Collection({
    name: "posts",
    type: "base",
  });

  // Add fields one by one
  collection.fields.add(new Field({
    name: "title",
    type: "text",
    required: true,
    max: 255,
  }));

  collection.fields.add(new Field({
    name: "status",
    type: "select",
    values: ["draft", "published"],
    maxSelect: 1,
  }));

  app.save(collection);
});
```

### Common Mistakes Checklist

- [ ] ❌ Used `new TextField()` instead of plain objects
- [ ] ❌ Used `schema:` instead of `fields:`
- [ ] ❌ Nested properties in `options: {}`
- [ ] ❌ Used collection name instead of ID for relations
- [ ] ✅ Used plain JSON objects in `fields` array
- [ ] ✅ Properties directly on field objects
- [ ] ✅ Used collection IDs for relation fields

---

## Summary

✅ **Migrations are automatic** - Just start PocketBase  
✅ **One-time execution** - Each migration runs once  
✅ **Version controlled** - Commit migrations to git  
✅ **Reversible** - Include rollback logic  
✅ **Production ready** - Same process everywhere  
✅ **Fields are plain objects** - Not class constructors (v0.23+)

No manual migration commands needed for daily development!
