# PocketBase JavaScript Best Practices Guide
## Schema Management & Migrations for LLM Integration

---

## Table of Contents
1. [Overview](#overview)
2. [Migration System](#migration-system)
3. [Field Types Reference](#field-types-reference)
4. [Creating Collections Programmatically](#creating-collections-programmatically)
5. [Advanced Patterns](#advanced-patterns)
6. [Hooks & Event System](#hooks--event-system)
7. [Record Operations](#record-operations)
8. [Best Practices](#best-practices)
9. [Common Patterns for LLM Agents](#common-patterns-for-llm-agents)

---

## Overview

PocketBase migrations in JavaScript allow you to:
- Define your entire database schema as code
- Version control all schema changes
- Run migrations automatically on server startup
- Revert changes with migration rollbacks
- Seed data programmatically
- Execute any custom logic needed for data transformation

All migrations are **executed only once** in each environment, stored in the `_migrations` table internally.

---

## Migration System

### Creating a Migration

```bash
./pocketbase migrate create "your_migration_name"
```

This creates a file like: `pb_migrations/1687801097_your_migration_name.js`

### Migration File Structure

```javascript
// pb_migrations/1687801097_your_migration_name.js

migrate((app) => {
  // UP - apply changes
  // Code here runs when applying the migration
}, (app) => {
  // DOWN - revert changes (optional)
  // Code here runs when rolling back the migration
})
```

**Key Points:**
- Both callbacks receive a transactional `app` instance
- Operations are atomic - all succeed or all fail
- The `downFunc` is optional but recommended
- Call `app.save()` to persist changes
- Throw errors to prevent migration application

### Automatic Migrations

When `--automigrate` is enabled (default), PocketBase automatically generates migrations when you make changes in the Dashboard. However, for LLM integration, you should write explicit migrations.

### Migration History

View applied migrations:
```bash
./pocketbase migrate history-sync  # Sync local history with applied migrations
```

Revert migrations:
```bash
./pocketbase migrate down 1  # Revert last migration
./pocketbase migrate down 3  # Revert last 3 migrations
```

---

## Field Types Reference

### Text Field
```javascript
new TextField({
  name: "description",
  required: false,
  max: 5000,      // max length
  min: 0,         // min length
  pattern: "",    // optional regex pattern
  presentable: false
})
```

### Email Field
```javascript
new EmailField({
  name: "email",
  required: true,
  presentable: true
})
```

### Number Field
```javascript
new NumberField({
  name: "count",
  required: false,
  min: 0,
  max: 1000,
  onlyInt: false  // allow decimals
})
```

### Bool Field
```javascript
new BoolField({
  name: "isActive",
  required: false
})
```

### Date Field
```javascript
new DateField({
  name: "publishedDate",
  required: false
})
```

### Autodate Field
```javascript
new AutodateField({
  name: "createdAt",
  onCreate: true,   // set on record creation
  onUpdate: false   // don't update on record change
})
```

### Select Field (Single or Multiple)
```javascript
new SelectField({
  name: "status",
  required: false,
  values: ["draft", "published", "archived"],
  maxSelect: 1      // 1 = single select, >1 = multiple
})

new SelectField({
  name: "tags",
  required: false,
  values: ["urgent", "important", "review"],
  maxSelect: null   // unlimited selections
})
```

### File Field
```javascript
new FileField({
  name: "attachment",
  required: false,
  maxSize: 5242880, // 5MB in bytes
  thumbs: ["100x100", "200x200"]  // auto-generate thumbnails
})
```

### Relation Field
```javascript
new RelationField({
  name: "author",
  required: true,
  collectionId: "USER_COLLECTION_ID",
  cascadeDelete: true,  // delete this record if related record is deleted
  maxSelect: 1,         // single relation
  presentable: true     // show this field in UI dropdowns
})

new RelationField({
  name: "tags",
  required: false,
  collectionId: "TAG_COLLECTION_ID",
  cascadeDelete: false,
  maxSelect: null       // multiple relations
})
```

### JSON Field
```javascript
new JSONField({
  name: "metadata",
  required: false,
  maxSize: 2000000    // 2MB, important for migrations!
})
```

### URL Field
```javascript
new URLField({
  name: "website",
  required: false,
  presentable: true
})
```

### Editor Field (Rich Text)
```javascript
new EditorField({
  name: "content",
  required: false
})
```

### GeoPoint Field
```javascript
new GeoPointField({
  name: "location",
  required: false
})
```

---

## Creating Collections Programmatically

### Basic Collection

```javascript
// pb_migrations/1687801097_create_posts.js

migrate((app) => {
  let collection = new Collection({
    type: "base",
    name: "posts",
    listRule: null,
    viewRule: null,
    createRule: null,
    updateRule: null,
    deleteRule: null,
    fields: [
      new TextField({
        name: "title",
        required: true,
        max: 200
      }),
      new TextField({
        name: "content",
        required: true
      }),
      new AutodateField({
        name: "created",
        onCreate: true,
        onUpdate: false
      }),
      new AutodateField({
        name: "updated",
        onCreate: true,
        onUpdate: true
      })
    ],
    indexes: [
      "CREATE INDEX idx_posts_title ON posts (title)"
    ]
  })

  app.save(collection)
}, (app) => {
  // Rollback
  let collection = app.findCollectionByNameOrId("posts")
  app.delete(collection)
})
```

### Auth Collection (Users)

```javascript
migrate((app) => {
  let collection = new Collection({
    type: "auth",  // Special auth type
    name: "users",
    fields: [
      new EmailField({
        name: "email",
        required: true,
        presentable: true
      }),
      new TextField({
        name: "username",
        required: true,
        unique: true
      })
    ],
    passwordAuth: {
      enabled: true,
      identityFields: ["email", "username"]
    },
    oauth2: {
      enabled: true,
      providers: [
        {
          name: "google",
          clientId: "YOUR_CLIENT_ID",
          clientSecret: "YOUR_CLIENT_SECRET"
        }
      ]
    },
    mfa: {
      enabled: true,
      duration: 3600
    }
  })

  app.save(collection)
})
```

### Collection with Relations

```javascript
migrate((app) => {
  // First, create the author collection
  let authorCollection = new Collection({
    type: "base",
    name: "authors",
    fields: [
      new TextField({
        name: "name",
        required: true
      })
    ]
  })
  app.save(authorCollection)

  // Get the ID for the relation
  let authors = app.findCollectionByNameOrId("authors")

  // Then create posts with a relation
  let postCollection = new Collection({
    type: "base",
    name: "posts",
    fields: [
      new TextField({
        name: "title",
        required: true
      }),
      new RelationField({
        name: "author",
        required: true,
        collectionId: authors.id,
        cascadeDelete: false,
        maxSelect: 1,
        presentable: true
      })
    ]
  })

  app.save(postCollection)
})
```

### View Collection (Query-Based)

```javascript
migrate((app) => {
  let collection = new Collection({
    type: "view",
    name: "active_posts",
    viewQuery: "SELECT id, title, content FROM posts WHERE status = 'published'"
  })

  app.save(collection)
})
```

---

## Advanced Patterns

### Adding Fields to Existing Collections

```javascript
migrate((app) => {
  let collection = app.findCollectionByNameOrId("posts")

  // Add new field
  collection.fields.add(new TextField({
    name: "slug",
    required: true
  }))

  // Or get existing field and modify it
  let titleField = collection.fields.getByName("title")
  titleField.max = 300

  app.save(collection)
}, (app) => {
  let collection = app.findCollectionByNameOrId("posts")
  collection.fields.remove("slug")
  app.save(collection)
})
```

### Removing Fields

```javascript
migrate((app) => {
  let collection = app.findCollectionByNameOrId("posts")
  collection.fields.remove("deprecatedField")
  app.save(collection)
})
```

### Adding Indexes

```javascript
migrate((app) => {
  let collection = app.findCollectionByNameOrId("posts")

  // Add regular index for faster queries
  collection.addIndex("idx_posts_status", false, "status")

  // Add unique constraint
  collection.addIndex("idx_posts_slug", true, "slug")

  // Add composite index for multiple columns
  collection.addIndex("idx_posts_author_date", false, "author", "created")

  app.save(collection)
})
```

### Data Migration (Type Conversion)

```javascript
migrate((app) => {
  // Convert all existing "count" text fields to numbers
  app.db().newQuery(
    "UPDATE posts SET count = CAST(count AS INTEGER)"
  ).execute()
}, (app) => {
  // Rollback conversion
  app.db().newQuery(
    "UPDATE posts SET count = CAST(count AS TEXT)"
  ).execute()
})
```

### Seeding Data

```javascript
migrate((app) => {
  let collection = app.findCollectionByNameOrId("categories")

  const categories = [
    { name: "Tech", color: "#FF5733" },
    { name: "Life", color: "#33FF57" },
    { name: "Other", color: "#3357FF" }
  ]

  for (let data of categories) {
    let record = new Record(collection)
    record.load(data)
    app.save(record)
  }
})
```

### Conditional Migrations

```javascript
migrate((app) => {
  try {
    // Only runs if collection doesn't exist
    app.findCollectionByNameOrId("posts")
  } catch {
    // Collection doesn't exist, create it
    let collection = new Collection({
      type: "base",
      name: "posts",
      fields: [/* ... */]
    })
    app.save(collection)
  }
})
```

### Updating Settings

```javascript
migrate((app) => {
  let settings = app.settings()

  settings.meta.appName = "My App"
  settings.meta.appURL = "https://example.com"
  settings.logs.maxDays = 7
  settings.smtp.enabled = true
  settings.smtp.host = "smtp.example.com"

  app.save(settings)
})
```

---

## Hooks & Event System

### Model Hooks (Fire Everywhere)

These fire regardless of how the record is created (API, migration, console command):

```javascript
// Before validation and INSERT
onRecordCreate((e) => {
  // e.app
  // e.record
  e.next()
}, "posts")

// After validation but before INSERT
onRecordCreateExecute((e) => {
  // e.app
  // e.record
  e.next()
}, "posts")

// After successful INSERT
onRecordAfterCreateSuccess((e) => {
  // e.app
  // e.record
  e.next()
}, "posts")

// After failed INSERT
onRecordAfterCreateError((e) => {
  // e.app
  // e.record
  // e.error
  e.next()
}, "posts")
```

### Update Hooks

```javascript
onRecordUpdate((e) => {
  // Before update
  e.next()
}, "posts")

onRecordUpdateExecute((e) => {
  // Right before UPDATE statement
  e.next()
}, "posts")

onRecordAfterUpdateSuccess((e) => {
  // After successful update
  e.next()
}, "posts")
```

### Delete Hooks

```javascript
onRecordDelete((e) => {
  // Before delete
  e.next()
}, "posts")

onRecordDeleteExecute((e) => {
  // Right before DELETE statement
  e.next()
}, "posts")

onRecordAfterDeleteSuccess((e) => {
  // After successful delete
  e.next()
}, "posts")
```

### Request Hooks (API Only)

These fire only when records are created/updated/deleted via API:

```javascript
onRecordCreateRequest((e) => {
  // e.app
  // e.collection
  // e.record
  // e.requestInfo (headers, auth, etc.)

  // Validate request
  if (!e.requestInfo.auth) {
    throw new Error("Unauthorized")
  }

  // Modify record before save
  e.record.set("author", e.requestInfo.auth.id)

  e.next()
}, "posts")

onRecordUpdateRequest((e) => {
  // Can validate or modify before update
  e.next()
}, "posts")

onRecordDeleteRequest((e) => {
  // Can prevent deletion
  if (e.record.get("published")) {
    throw new Error("Cannot delete published posts")
  }
  e.next()
}, "posts")
```

### Record Enrichment

```javascript
onRecordEnrich((e) => {
  // Hide sensitive fields
  e.record.hide("password")

  // Add computed fields
  if (e.requestInfo.auth?.collection()?.name == "users") {
    e.record.withCustomData(true)
    e.record.set("isAdmin", e.record.get("role") == "admin")
  }

  e.next()
}, "posts")
```

### Hook Error Handling

```javascript
onRecordCreate((e) => {
  if (!isValidData(e.record)) {
    throw new Error("Invalid data format")
  }
  e.next()
}, "posts")

// Or prevent continuation without error
onRecordCreate((e) => {
  // Don't call e.next() to stop the chain
  if (shouldSkip(e.record)) {
    return  // Hook chain stops here
  }
  e.next()
}, "posts")
```

---

## Record Operations

### Querying Records

```javascript
// Find by ID
let record = $app.findRecordById("posts", "RECORD_ID")

// Find by field value
let record = $app.findFirstRecordByData("posts", "slug", "my-post")

// Find with filter expression
let record = $app.findFirstRecordByFilter(
  "posts",
  "status = 'published' && author = {:author_id}",
  { "author_id": "ABC123" }
)

// Find all records
let records = $app.findAllRecords("posts")

// Find with filter and sorting
let records = $app.findRecordsByFilter(
  "posts",
  "status = 'published'",
  "-created",  // sort descending by created
  10,          // limit
  0            // offset
)

// Advanced query builder
let records = []
$app.recordQuery("posts")
  .andWhere($dbx.exp("status = 'published'"))
  .orderBy("-created")
  .limit(10)
  .all(records)
```

### Creating Records

```javascript
let collection = $app.findCollectionByNameOrId("posts")

let record = new Record(collection)
record.set("title", "My Post")
record.set("content", "Post content")
record.set("author", "AUTHOR_ID")

app.save(record)
```

### Updating Records

```javascript
let record = $app.findRecordById("posts", "RECORD_ID")
record.set("status", "published")
record.set("views", record.get("views") + 1)

app.save(record)
```

### Deleting Records

```javascript
let record = $app.findRecordById("posts", "RECORD_ID")
app.delete(record)
```

### Record Copies

```javascript
// Get original DB state
let original = record.original()

// Get latest clean copy
let fresh = record.fresh()

// Get deep copy with all data
let copy = record.clone()

// Compare old vs new values
if (record.original().get("status") != record.get("status")) {
  // Status changed
}
```

---

## Best Practices

### 1. Version Control

Always commit migrations to version control:

```bash
git add pb_migrations/
git commit -m "Add user profile collection with fields"
```

### 2. Idempotent Migrations

Write migrations that can be safely re-run:

```javascript
migrate((app) => {
  try {
    app.findCollectionByNameOrId("posts")
    // Collection already exists, skip creation
  } catch {
    let collection = new Collection({
      type: "base",
      name: "posts",
      fields: [/* ... */]
    })
    app.save(collection)
  }
})
```

### 3. Backup Before Major Changes

```bash
cp -r pb_data pb_data_backup_$(date +%Y%m%d)
```

### 4. Test Locally First

Always test migrations locally before deploying:

```bash
./pocketbase serve
# Verify changes work
./pocketbase migrate down 1
# Verify rollback works
./pocketbase serve
# Re-apply migration
```

### 5. Clear Migration History During Development

Use `migrate history-sync` to clean up unnecessary intermediate migrations:

```bash
./pocketbase migrate history-sync
```

### 6. Separate Data Changes from Schema Changes

Keep data migrations separate from schema migrations for clarity:

```
pb_migrations/
â”œâ”€â”€ 1687801097_create_posts.js      # Schema only
â”œâ”€â”€ 1687801098_seed_categories.js   # Data only
â””â”€â”€ 1687801099_migrate_user_data.js # Data transformation
```

### 7. Transactions for Related Operations

```javascript
migrate((app) => {
  app.runInTransaction((txApp) => {
    // Create collection
    let authors = new Collection({
      type: "base",
      name: "authors",
      fields: [new TextField({ name: "name" })]
    })
    txApp.save(authors)

    // Create posts with relation
    let posts = new Collection({
      type: "base",
      name: "posts",
      fields: [
        new RelationField({
          name: "author",
          collectionId: authors.id
        })
      ]
    })
    txApp.save(posts)

    // If any fails, entire transaction rolls back
  })
})
```

### 8. Document Complex Migrations

```javascript
migrate((app) => {
  /**
   * Migration: Refactor user roles
   * 
   * Changes:
   * - Adds "role" select field to users
   * - Migrates existing "isAdmin" boolean to role values
   * - Removes old "isAdmin" field
   * 
   * Data Migration:
   * - isAdmin=true â†’ role="admin"
   * - isAdmin=false â†’ role="user"
   */

  let users = app.findCollectionByNameOrId("users")

  // Add new role field
  users.fields.add(new SelectField({
    name: "role",
    values: ["user", "admin", "moderator"]
  }))

  app.save(users)
})
```

---

## Common Patterns for LLM Agents

### Pattern 1: Schema Discovery Function

```javascript
// pb_hooks/schema.js - Exposed as helper for agents

function getCollectionSchema(collectionName) {
  let collection = $app.findCollectionByNameOrId(collectionName)

  return {
    name: collection.name,
    type: collection.type,
    fields: collection.fields.map(f => ({
      name: f.name,
      type: f.type,
      required: f.required,
      presentable: f.presentable,
      options: f.options  // field-specific options
    })),
    rules: {
      list: collection.listRule,
      view: collection.viewRule,
      create: collection.createRule,
      update: collection.updateRule,
      delete: collection.deleteRule
    }
  }
}

onBootstrap((e) => {
  e.next()
  // Available to custom commands or via API
})
```

### Pattern 2: Migration Template Function

```javascript
// pb_hooks/migration-helpers.js

function createBaseCollection(name, fields = [], rules = {}) {
  return new Collection({
    type: "base",
    name: name,
    listRule: rules.list || null,
    viewRule: rules.view || null,
    createRule: rules.create || null,
    updateRule: rules.update || null,
    deleteRule: rules.delete || null,
    fields: fields
  })
}

function createAuthCollection(name, identityFields = [], rules = {}) {
  return new Collection({
    type: "auth",
    name: name,
    fields: [
      new EmailField({ name: "email", required: true }),
      ...identityFields
    ],
    passwordAuth: {
      enabled: true,
      identityFields: ["email", ...identityFields.map(f => f.name)]
    },
    listRule: rules.list || null,
    viewRule: rules.view || null,
    createRule: rules.create || null,
    updateRule: rules.update || null,
    deleteRule: rules.delete || null
  })
}
```

### Pattern 3: Batch Record Operations

```javascript
migrate((app) => {
  let collection = app.findCollectionByNameOrId("posts")

  const bulkData = [
    { title: "Post 1", slug: "post-1" },
    { title: "Post 2", slug: "post-2" },
    { title: "Post 3", slug: "post-3" }
  ]

  app.runInTransaction((txApp) => {
    for (let data of bulkData) {
      let record = new Record(collection)
      record.load(data)
      txApp.save(record)
    }
  })
})
```

### Pattern 4: Collection Modification Workflow

```javascript
migrate((app) => {
  let collection = app.findCollectionByNameOrId("posts")

  // Step 1: Add new field
  collection.fields.add(new TextField({
    name: "excerpt",
    required: false
  }))

  // Step 2: Add index
  collection.addIndex("idx_posts_excerpt", false, "excerpt")

  // Step 3: Save changes
  app.save(collection)

  // Step 4: Populate existing records
  app.runInTransaction((txApp) => {
    let records = txApp.findAllRecords("posts")
    for (let record of records) {
      let content = record.get("content")
      record.set("excerpt", content.substring(0, 200) + "...")
      txApp.save(record)
    }
  })
})
```

### Pattern 5: Conditional Field Creation Based on Environment

```javascript
migrate((app) => {
  let collection = app.findCollectionByNameOrId("posts")

  // Check if running in development
  let env = $os.getenv("APP_ENV") || "development"

  if (env == "development") {
    collection.fields.add(new TextField({
      name: "debugInfo",
      required: false
    }))
  }

  app.save(collection)
})
```

---

## Recommended Workflow for LLM Agents

1. **Schema Discovery**: Agent queries existing collections and fields
2. **Validation**: Agent validates proposed changes against rules
3. **Migration Generation**: Agent creates migration files with proper structure
4. **Testing**: Agent tests migration in transaction context
5. **Execution**: Agent applies migration via `app.save()`
6. **Verification**: Agent queries schema to confirm changes

### Example Agent-Friendly API Structure

```javascript
// pb_hooks/agent-api.js

function describeSchema() {
  return $app.findAllCollections().map(c => ({
    name: c.name,
    type: c.type,
    fieldCount: c.fields.length,
    fields: c.fields.map(f => f.name + ":" + f.type)
  }))
}

function validateFieldName(fieldName) {
  // Ensure field names are valid
  return /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(fieldName)
}

function validateCollectionName(name) {
  return /^[a-z_][a-z0-9_]*$/.test(name)
}

function applyMigration(collectionName, operations) {
  let collection = $app.findCollectionByNameOrId(collectionName)

  for (let op of operations) {
    if (op.type == "addField") {
      // Add field based on op.field definition
    } else if (op.type == "removeField") {
      collection.fields.remove(op.fieldName)
    } else if (op.type == "updateField") {
      let field = collection.fields.getByName(op.fieldName)
      Object.assign(field, op.updates)
    }
  }

  $app.save(collection)
}
```

---

## Summary

For LLM agents, focus on:

1. **Deterministic**: All migrations are recorded and replayable
2. **Composable**: Start with small migration files, combine them
3. **Idempotent**: Check before creating to avoid duplicates
4. **Transactional**: Use `app.runInTransaction()` for related operations
5. **Inspectable**: Schema is queryable and introspectable
6. **Versioned**: All changes in git history for audit trail

This structure gives LLM agents a clear, safe API for schema management without requiring UI access.