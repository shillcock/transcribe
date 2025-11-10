# PocketBase for LLM Agents: Practical Examples & Patterns

---

## Real-World Migration Examples

### Example 1: E-Commerce Schema

```javascript
// pb_migrations/1700000001_create_ecommerce_schema.js

migrate((app) => {
  // 1. Create categories collection
  let categories = new Collection({
    type: "base",
    name: "categories",
    fields: [
      new TextField({
        name: "name",
        required: true,
        max: 100
      }),
      new TextField({
        name: "slug",
        required: true
      }),
      new EditorField({
        name: "description"
      })
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_categories_slug ON categories (slug)"
    ]
  })
  app.save(categories)

  // 2. Create products collection
  let categoriesId = categories.id
  let products = new Collection({
    type: "base",
    name: "products",
    fields: [
      new TextField({
        name: "name",
        required: true,
        max: 255
      }),
      new TextField({
        name: "sku",
        required: true
      }),
      new EditorField({
        name: "description"
      }),
      new NumberField({
        name: "price",
        required: true,
        min: 0
      }),
      new NumberField({
        name: "stock",
        required: true,
        onlyInt: true,
        min: 0
      }),
      new FileField({
        name: "image",
        thumbs: ["100x100", "300x300", "800x800"]
      }),
      new RelationField({
        name: "category",
        required: true,
        collectionId: categoriesId,
        maxSelect: 1,
        presentable: true
      }),
      new SelectField({
        name: "status",
        values: ["draft", "active", "discontinued"],
        required: true
      }),
      new AutodateField({
        name: "created",
        onCreate: true
      }),
      new AutodateField({
        name: "updated",
        onUpdate: true
      })
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_products_sku ON products (sku)",
      "CREATE INDEX idx_products_category ON products (category)",
      "CREATE INDEX idx_products_status ON products (status)"
    ]
  })
  app.save(products)

  // 3. Create orders collection
  let orders = new Collection({
    type: "base",
    name: "orders",
    fields: [
      new TextField({
        name: "orderNumber",
        required: true
      }),
      new RelationField({
        name: "products",
        required: true,
        collectionId: products.id,
        maxSelect: null,
        presentable: true
      }),
      new NumberField({
        name: "totalAmount",
        required: true,
        min: 0
      }),
      new SelectField({
        name: "status",
        values: ["pending", "paid", "shipped", "delivered", "cancelled"],
        required: true
      }),
      new AutodateField({
        name: "created",
        onCreate: true
      })
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_orders_number ON orders (orderNumber)",
      "CREATE INDEX idx_orders_status ON orders (status)"
    ]
  })
  app.save(orders)
}, (app) => {
  // Rollback: delete all collections in reverse order
  app.delete(app.findCollectionByNameOrId("orders"))
  app.delete(app.findCollectionByNameOrId("products"))
  app.delete(app.findCollectionByNameOrId("categories"))
})
```

### Example 2: Blog Platform with Users

```javascript
// pb_migrations/1700000002_create_blog_schema.js

migrate((app) => {
  // 1. Create users auth collection
  let users = new Collection({
    type: "auth",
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
        presentable: true
      }),
      new TextField({
        name: "displayName"
      }),
      new TextField({
        name: "avatar"
      }),
      new SelectField({
        name: "role",
        values: ["user", "author", "admin"],
        required: true
      })
    ],
    passwordAuth: {
      enabled: true,
      identityFields: ["email", "username"]
    },
    indexes: [
      "CREATE UNIQUE INDEX idx_users_email ON users (email)",
      "CREATE UNIQUE INDEX idx_users_username ON users (username)"
    ]
  })
  app.save(users)

  let usersId = users.id

  // 2. Create posts collection
  let posts = new Collection({
    type: "base",
    name: "posts",
    fields: [
      new TextField({
        name: "title",
        required: true,
        max: 255
      }),
      new TextField({
        name: "slug",
        required: true
      }),
      new EditorField({
        name: "content",
        required: true
      }),
      new TextField({
        name: "excerpt",
        max: 500
      }),
      new RelationField({
        name: "author",
        required: true,
        collectionId: usersId,
        maxSelect: 1,
        presentable: true
      }),
      new SelectField({
        name: "status",
        values: ["draft", "published", "archived"],
        required: true
      }),
      new NumberField({
        name: "views",
        onlyInt: true,
        min: 0
      }),
      new FileField({
        name: "coverImage"
      }),
      new AutodateField({
        name: "published"
      }),
      new AutodateField({
        name: "created",
        onCreate: true
      }),
      new AutodateField({
        name: "updated",
        onUpdate: true
      })
    ],
    listRule: "status = 'published' || author = @request.auth.id",
    viewRule: "status = 'published' || author = @request.auth.id",
    createRule: "author = @request.auth.id && @request.auth.role ?= 'author' || @request.auth.role ?= 'admin'",
    updateRule: "author = @request.auth.id || @request.auth.role = 'admin'",
    deleteRule: "author = @request.auth.id || @request.auth.role = 'admin'",
    indexes: [
      "CREATE UNIQUE INDEX idx_posts_slug ON posts (slug)",
      "CREATE INDEX idx_posts_author ON posts (author)",
      "CREATE INDEX idx_posts_status ON posts (status)",
      "CREATE INDEX idx_posts_published ON posts (published)"
    ]
  })
  app.save(posts)

  let postsId = posts.id

  // 3. Create comments collection
  let comments = new Collection({
    type: "base",
    name: "comments",
    fields: [
      new EditorField({
        name: "content",
        required: true
      }),
      new RelationField({
        name: "post",
        required: true,
        collectionId: postsId,
        cascadeDelete: true,
        maxSelect: 1
      }),
      new RelationField({
        name: "author",
        required: true,
        collectionId: usersId,
        maxSelect: 1,
        presentable: true
      }),
      new SelectField({
        name: "status",
        values: ["pending", "approved", "rejected"],
        required: true
      }),
      new AutodateField({
        name: "created",
        onCreate: true
      })
    ],
    listRule: "status = 'approved'",
    viewRule: "status = 'approved'",
    createRule: "@request.auth.id != ''",
    updateRule: "author = @request.auth.id || @request.auth.role = 'admin'",
    deleteRule: "author = @request.auth.id || @request.auth.role = 'admin'",
    indexes: [
      "CREATE INDEX idx_comments_post ON comments (post)",
      "CREATE INDEX idx_comments_author ON comments (author)",
      "CREATE INDEX idx_comments_status ON comments (status)"
    ]
  })
  app.save(comments)
}, (app) => {
  app.delete(app.findCollectionByNameOrId("comments"))
  app.delete(app.findCollectionByNameOrId("posts"))
  app.delete(app.findCollectionByNameOrId("users"))
})
```

---

## Advanced Migration Patterns

### Pattern: Field Type Migration

```javascript
// pb_migrations/1700000003_migrate_field_types.js

migrate((app) => {
  // Scenario: Convert "status" text field to select field

  let posts = app.findCollectionByNameOrId("posts")

  // Step 1: Add temporary select field with new type
  posts.fields.add(new SelectField({
    name: "status_new",
    values: ["draft", "published", "archived"],
    required: true
  }))
  app.save(posts)

  // Step 2: Copy data from old field to new field
  app.db().newQuery(
    "UPDATE posts SET status_new = status"
  ).execute()

  // Step 3: Remove old field
  posts.fields.remove("status")
  app.save(posts)

  // Step 4: Rename new field to original name
  let field = posts.fields.getByName("status_new")
  field.name = "status"
  app.save(posts)
}, (app) => {
  // Rollback: reverse the process
  let posts = app.findCollectionByNameOrId("posts")

  posts.fields.add(new TextField({
    name: "status_old",
    required: true
  }))
  app.save(posts)

  app.db().newQuery(
    "UPDATE posts SET status_old = status"
  ).execute()

  posts.fields.remove("status")
  let field = posts.fields.getByName("status_old")
  field.name = "status"
  app.save(posts)
})
```

### Pattern: Composite Unique Constraints

```javascript
// pb_migrations/1700000004_add_composite_indexes.js

migrate((app) => {
  // Ensure a user can only have one record per item
  // (e.g., user can't like the same post twice)

  let collection = app.findCollectionByNameOrId("likes")

  collection.addIndex("idx_likes_user_post", true, "user", "post")

  app.save(collection)
})
```

### Pattern: Data Transformation with Complex Logic

```javascript
// pb_migrations/1700000005_transform_user_data.js

migrate((app) => {
  // Split "fullName" into "firstName" and "lastName"

  let users = app.findCollectionByNameOrId("users")

  // 1. Add new fields
  users.fields.add(new TextField({ name: "firstName" }))
  users.fields.add(new TextField({ name: "lastName" }))
  app.save(users)

  // 2. Transform existing data
  app.runInTransaction((txApp) => {
    let records = txApp.findAllRecords("users")

    for (let record of records) {
      let fullName = record.get("fullName") || ""
      let parts = fullName.split(" ")

      record.set("firstName", parts[0] || "")
      record.set("lastName", parts[1] || "")

      txApp.saveNoValidate(record)
    }
  })

  // 3. Remove old field
  users.fields.remove("fullName")
  app.save(users)
})
```

---

## LLM Agent Helper Functions

### Schema Introspection API

```javascript
// pb_hooks/schema-introspection.js

function getAllCollections() {
  return $app.findAllCollections().map(collection => ({
    id: collection.id,
    name: collection.name,
    type: collection.type,
    system: collection.system,
    fields: getFieldsInfo(collection),
    rules: {
      list: collection.listRule,
      view: collection.viewRule,
      create: collection.createRule,
      update: collection.updateRule,
      delete: collection.deleteRule
    }
  }))
}

function getCollectionInfo(collectionName) {
  let collection = $app.findCollectionByNameOrId(collectionName)
  return {
    id: collection.id,
    name: collection.name,
    type: collection.type,
    fields: getFieldsInfo(collection),
    indexes: collection.indexes,
    rules: {
      list: collection.listRule,
      view: collection.viewRule,
      create: collection.createRule,
      update: collection.updateRule,
      delete: collection.deleteRule
    }
  }
}

function getFieldsInfo(collection) {
  return collection.fields.map(field => {
    let fieldInfo = {
      id: field.id,
      name: field.name,
      type: field.type,
      required: field.required,
      presentable: field.presentable,
      system: field.system,
      hidden: field.hidden
    }

    // Add type-specific options
    if (field.type === "text") {
      fieldInfo.max = field.max
      fieldInfo.min = field.min
      fieldInfo.pattern = field.pattern
    } else if (field.type === "number") {
      fieldInfo.min = field.min
      fieldInfo.max = field.max
      fieldInfo.onlyInt = field.onlyInt
    } else if (field.type === "select") {
      fieldInfo.values = field.values
      fieldInfo.maxSelect = field.maxSelect
    } else if (field.type === "file") {
      fieldInfo.maxSize = field.maxSize
    } else if (field.type === "relation") {
      fieldInfo.collectionId = field.collectionId
      fieldInfo.cascadeDelete = field.cascadeDelete
      fieldInfo.maxSelect = field.maxSelect
      fieldInfo.minSelect = field.minSelect
    } else if (field.type === "json") {
      fieldInfo.maxSize = field.maxSize
    }

    return fieldInfo
  })
}

// Expose via API or hooks
onBootstrap((e) => {
  e.next()
})
```

### Migration Validation API

```javascript
// pb_hooks/migration-validation.js

function validateCollectionName(name) {
  // Collections must be lowercase alphanumeric + underscore
  // Cannot start with pb_ (reserved for system)
  if (!/^[a-z_][a-z0-9_]*$/.test(name)) {
    throw new Error(`Invalid collection name: ${name}`)
  }
  if (name.startsWith("pb_")) {
    throw new Error("Collection name cannot start with 'pb_'")
  }
}

function validateFieldName(name) {
  // Fields must be alphanumeric + underscore
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
    throw new Error(`Invalid field name: ${name}`)
  }
  // Reserved field names in system collections
  if (["id", "created", "updated"].includes(name)) {
    throw new Error(`Field name '${name}' is reserved`)
  }
}

function validateFieldValue(fieldType, value) {
  switch (fieldType) {
    case "text":
      if (typeof value !== "string") throw new Error("Text field requires string value")
      break
    case "number":
      if (typeof value !== "number") throw new Error("Number field requires numeric value")
      break
    case "bool":
      if (typeof value !== "boolean") throw new Error("Bool field requires boolean value")
      break
    case "email":
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw new Error("Invalid email format")
      break
  }
}

function validateRelationExists(collectionId) {
  try {
    $app.findCollectionByNameOrId(collectionId)
  } catch {
    throw new Error(`Referenced collection '${collectionId}' does not exist`)
  }
}
```

### Migration Generator Helper

```javascript
// pb_hooks/migration-generator.js

function generateCollectionCode(collectionName, fields, options = {}) {
  let code = `
let collection = new Collection({
  type: "${options.type || 'base'}",
  name: "${collectionName}",
  listRule: ${JSON.stringify(options.listRule || null)},
  viewRule: ${JSON.stringify(options.viewRule || null)},
  createRule: ${JSON.stringify(options.createRule || null)},
  updateRule: ${JSON.stringify(options.updateRule || null)},
  deleteRule: ${JSON.stringify(options.deleteRule || null)},
  fields: [\n`

  for (let field of fields) {
    code += `    new ${field.type}Field(${JSON.stringify(field.options, null, 6)}),\n`
  }

  code += `  ]\n})\n`
  code += `app.save(collection)\n`

  return code
}

function generateFieldCode(fieldType, fieldName, options = {}) {
  let opts = {
    name: fieldName,
    required: options.required || false,
    ...options
  }

  return `new ${capitalize(fieldType)}Field(${JSON.stringify(opts, null, 2)})`
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1)
}
```

---

## LLM Integration Examples

### Example 1: Agent Creates a New Collection

```javascript
// Simulate what an LLM agent would do

let agentRequest = {
  action: "create_collection",
  collectionName: "articles",
  fields: [
    { name: "title", type: "text", options: { required: true, max: 255 } },
    { name: "content", type: "editor", options: { required: true } },
    { name: "author", type: "text", options: { required: true } },
    { name: "published", type: "date", options: { required: false } }
  ],
  rules: {
    create: "@request.auth.id != ''",
    update: "@request.auth.id != ''"
  }
}

// In a migration or hook:
migrate((app) => {
  validateCollectionName(agentRequest.collectionName)

  let fields = []
  for (let fieldDef of agentRequest.fields) {
    validateFieldName(fieldDef.name)

    let fieldClass = fieldDef.type.charAt(0).toUpperCase() + fieldDef.type.slice(1) + "Field"
    let fieldInstance = new (global[fieldClass])(fieldDef.options)
    fields.push(fieldInstance)
  }

  let collection = new Collection({
    type: "base",
    name: agentRequest.collectionName,
    fields: fields,
    createRule: agentRequest.rules.create,
    updateRule: agentRequest.rules.update
  })

  app.save(collection)
})
```

### Example 2: Agent Modifies Collection Schema

```javascript
let agentRequest = {
  action: "modify_collection",
  collectionName: "articles",
  operations: [
    {
      op: "add_field",
      field: { name: "tags", type: "select", options: { values: ["tech", "life", "other"] } }
    },
    {
      op: "add_index",
      indexName: "idx_articles_author",
      unique: false,
      columns: ["author"]
    }
  ]
}

// In a migration:
migrate((app) => {
  let collection = app.findCollectionByNameOrId(agentRequest.collectionName)

  for (let operation of agentRequest.operations) {
    if (operation.op === "add_field") {
      let fieldClass = operation.field.type.charAt(0).toUpperCase() + operation.field.type.slice(1) + "Field"
      let field = new (global[fieldClass])(operation.field.options)
      collection.fields.add(field)
    } else if (operation.op === "add_index") {
      collection.addIndex(operation.indexName, operation.unique, ...operation.columns)
    }
  }

  app.save(collection)
})
```

---

## Key Takeaways for LLM Agents

1. **Always validate** before creating/modifying collections
2. **Use transactions** for multiple related operations
3. **Include rollback logic** in migrations for safety
4. **Query schema** to understand current state before proposing changes
5. **Document intent** in migration comments
6. **Test incrementally** - don't create entire schema at once
7. **Use proper field types** - don't use generic text when specific types exist
8. **Set appropriate rules** - security rules should be clear and documented
9. **Create indexes** on frequently queried fields
10. **Handle errors gracefully** - wrap in try-catch where appropriate
