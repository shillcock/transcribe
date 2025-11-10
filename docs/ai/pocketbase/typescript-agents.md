# PocketBase TypeScript for LLM Agents: Implementation Guide

---

## Overview

This guide teaches LLM agents how to work with PocketBase using TypeScript, focusing on programmatic schema management and type-safe operations without UI interaction.

## Related Documentation

- **[PocketBase Hooks Quirks and Best Practices](./hooks-quirks.md)** - Learnings about JavaScript hooks, scoping issues, and middleware patterns
- **[PocketBase Summary](./summary.md)** - High-level overview of PocketBase
- **[PocketBase TypeScript Guide](./typescript.md)** - TypeScript-specific patterns and examples

---

## For LLM Agents: Core Concepts

### What LLMs Need to Understand

1. **PocketBase = Database + API Server**
   - Single file binary: `pocketbase`
   - REST API at `http://localhost:8090`
   - JavaScript/TypeScript for client SDK

2. **Schema = Collections**
   - Similar to database tables
   - Each has fields with types
   - Accessed via `pb.collection('name')`

3. **Type Safety = Predictable Results**
   - TypeScript generics for queries: `getOne<PostType>()`
   - Generated types from schema
   - Validation before requests

4. **Migrations = Versioned Schema**
   - Code-based schema changes
   - Auto-applied on server start
   - Stored in `pb_migrations/` directory

---

## Agent Task: Introspect Schema

**Goal**: Agent queries what collections and fields exist

```typescript
// agent-tools/schema-inspector.ts

import PocketBase from 'pocketbase'

interface FieldInfo {
  name: string
  type: string
  required: boolean
  options?: Record<string, any>
}

interface CollectionInfo {
  name: string
  fields: FieldInfo[]
  type: 'base' | 'auth' | 'view'
}

class SchemaInspector {
  constructor(private pb: PocketBase) {}

  /**
   * Get ALL collections
   */
  async getAllCollections(): Promise<CollectionInfo[]> {
    try {
      const collections = await this.pb.collections.getFullList()
      
      return collections.map(col => ({
        name: col.name,
        type: col.type as 'base' | 'auth' | 'view',
        fields: col.fields.map(field => ({
          name: field.name,
          type: field.type,
          required: field.required,
          options: field.options || {}
        }))
      }))
    } catch (error) {
      throw new Error(`Failed to fetch collections: ${error}`)
    }
  }

  /**
   * Get specific collection
   */
  async getCollection(name: string): Promise<CollectionInfo> {
    try {
      const collection = await this.pb.collections.getOne(name)
      
      return {
        name: collection.name,
        type: collection.type as 'base' | 'auth' | 'view',
        fields: collection.fields.map(field => ({
          name: field.name,
          type: field.type,
          required: field.required,
          options: field.options || {}
        }))
      }
    } catch (error) {
      throw new Error(`Collection '${name}' not found: ${error}`)
    }
  }

  /**
   * Check if field exists
   */
  async fieldExists(collectionName: string, fieldName: string): Promise<boolean> {
    try {
      const collection = await this.getCollection(collectionName)
      return collection.fields.some(f => f.name === fieldName)
    } catch {
      return false
    }
  }

  /**
   * Get relation target collection
   */
  async getRelationTarget(collectionName: string, fieldName: string): Promise<string | null> {
    try {
      const collection = await this.pb.collections.getOne(collectionName)
      const field = collection.fields.find(f => f.name === fieldName)
      
      if (field?.type === 'relation' && field.options?.collectionId) {
        return field.options.collectionId
      }
      return null
    } catch {
      return null
    }
  }
}

// Agent usage
const inspector = new SchemaInspector(pb)

// Get all collections
const allCollections = await inspector.getAllCollections()
console.log('Available collections:', allCollections.map(c => c.name))

// Get specific collection
const postsSchema = await inspector.getCollection('posts')
console.log('Posts fields:', postsSchema.fields)

// Check if field exists
const hasAuthor = await inspector.fieldExists('posts', 'author')
console.log('Posts has author field:', hasAuthor)
```

---

## Agent Task: Generate Types

**Goal**: Create TypeScript types matching schema

```typescript
// agent-tools/type-generator.ts

interface GeneratedTypes {
  recordTypes: string
  responseTypes: string
  enumTypes: string
  collectionEnum: string
}

class TypeGenerator {
  constructor(private pb: PocketBase) {}

  /**
   * Generate all TypeScript types from schema
   */
  async generateTypes(): Promise<GeneratedTypes> {
    const collections = await this.pb.collections.getFullList()
    
    let recordTypes = ''
    let responseTypes = ''
    let enumTypes = ''
    const collectionNames: string[] = []

    for (const collection of collections) {
      collectionNames.push(collection.name)
      
      // Generate record type
      recordTypes += this.generateRecordType(collection)
      
      // Generate response type
      responseTypes += this.generateResponseType(collection)
      
      // Generate enum types for select fields
      for (const field of collection.fields) {
        if (field.type === 'select' && field.options?.values?.length) {
          enumTypes += this.generateSelectEnum(collection.name, field)
        }
      }
    }

    const collectionEnum = this.generateCollectionEnum(collectionNames)

    return {
      recordTypes,
      responseTypes,
      enumTypes,
      collectionEnum
    }
  }

  private generateRecordType(collection: any): string {
    const fields = collection.fields.map(field => {
      const fieldType = this.getTypeScriptType(field)
      const required = field.required ? '' : '?'
      return `  ${field.name}${required}: ${fieldType}`
    }).join('\n')

    return `
export interface ${this.capitalize(collection.name)}Record {
${fields}
  id: string
  created: string
  updated: string
}
`
  }

  private generateResponseType(collection: any): string {
    return `
export interface ${this.capitalize(collection.name)}Response extends ${this.capitalize(collection.name)}Record {
  expand?: Record<string, any>
}
`
  }

  private generateSelectEnum(collectionName: string, field: any): string {
    const enumName = `${this.capitalize(collectionName)}${this.capitalize(field.name)}Options`
    const values = field.options.values.map((v: string) => {
      return `  ${this.camelToScreamingSnake(v)} = '${v}'`
    }).join(',\n')

    return `
export enum ${enumName} {
${values}
}
`
  }

  private generateCollectionEnum(names: string[]): string {
    const values = names.map(name => {
      return `  ${this.camelToScreamingSnake(name)} = '${name}'`
    }).join(',\n')

    return `
export enum Collections {
${values}
}
`
  }

  private getTypeScriptType(field: any): string {
    const baseType = {
      'text': 'string',
      'email': 'string',
      'number': 'number',
      'bool': 'boolean',
      'date': 'string',
      'select': 'string | string[]',
      'file': 'string',
      'relation': 'string | string[]',
      'json': 'Record<string, any>',
      'url': 'string',
      'editor': 'string',
      'autodate': 'string',
      'geopoint': 'Record<string, number>'
    }[field.type] || 'any'

    return baseType
  }

  private capitalize(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1).replace(/_./g, x => x[1].toUpperCase())
  }

  private camelToScreamingSnake(str: string): string {
    return str.replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase()
  }
}

// Agent usage
const generator = new TypeGenerator(pb)
const types = await generator.generateTypes()
console.log('Generated types:', types.collectionEnum)
```

---

## Agent Task: Create Collection

**Goal**: Programmatically create a new collection via TypeScript

```typescript
// agent-tools/collection-creator.ts

import PocketBase from 'pocketbase'

interface FieldDefinition {
  name: string
  type: string
  required?: boolean
  [key: string]: any
}

interface CollectionDefinition {
  name: string
  fields: FieldDefinition[]
  type?: 'base' | 'auth' | 'view'
}

class CollectionCreator {
  constructor(private pb: PocketBase) {}

  /**
   * Validate collection name before creating
   */
  private validateCollectionName(name: string): void {
    if (!/^[a-z_][a-z0-9_]*$/.test(name)) {
      throw new Error(`Invalid collection name: '${name}'. Must be lowercase alphanumeric + underscore.`)
    }
    if (name.startsWith('pb_')) {
      throw new Error(`Collection name cannot start with 'pb_'`)
    }
  }

  /**
   * Validate field name
   */
  private validateFieldName(name: string): void {
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
      throw new Error(`Invalid field name: '${name}'. Must be alphanumeric + underscore.`)
    }
  }

  /**
   * Create field instance based on type
   */
  private createFieldInstance(fieldDef: FieldDefinition): any {
    this.validateFieldName(fieldDef.name)

    const fieldOptions = { ...fieldDef }
    delete fieldOptions.type

    // Map type names to PocketBase field classes
    const typeMap: Record<string, string> = {
      'text': 'TextField',
      'email': 'EmailField',
      'number': 'NumberField',
      'bool': 'BoolField',
      'date': 'DateField',
      'autodate': 'AutodateField',
      'select': 'SelectField',
      'file': 'FileField',
      'relation': 'RelationField',
      'json': 'JSONField',
      'url': 'URLField',
      'editor': 'EditorField',
      'geopoint': 'GeoPointField'
    }

    const FieldClass = (global as any)[typeMap[fieldDef.type]]
    if (!FieldClass) {
      throw new Error(`Unknown field type: '${fieldDef.type}'`)
    }

    return new FieldClass(fieldOptions)
  }

  /**
   * Create a new collection
   */
  async createCollection(definition: CollectionDefinition): Promise<any> {
    this.validateCollectionName(definition.name)

    // Check if collection already exists
    try {
      await this.pb.collections.getOne(definition.name)
      throw new Error(`Collection '${definition.name}' already exists`)
    } catch (error) {
      if ((error as any).status === 404) {
        // Good - collection doesn't exist
      } else {
        throw error
      }
    }

    // Create fields
    const fields = definition.fields.map(fieldDef => this.createFieldInstance(fieldDef))

    // Create collection
    const collection = new (global as any).Collection({
      type: definition.type || 'base',
      name: definition.name,
      fields: fields,
      listRule: null,
      viewRule: null,
      createRule: null,
      updateRule: null,
      deleteRule: null
    })

    // Save collection
    await this.pb.collections.create(collection)
    return collection
  }

  /**
   * Agent-friendly: generate migration code
   */
  generateMigrationCode(definition: CollectionDefinition): string {
    let code = `migrate((app) => {\n`
    code += `  let collection = new Collection({\n`
    code += `    type: "${definition.type || 'base'}",\n`
    code += `    name: "${definition.name}",\n`
    code += `    fields: [\n`

    for (const field of definition.fields) {
      const options = { ...field }
      delete options.type
      code += `      new ${field.type.charAt(0).toUpperCase() + field.type.slice(1)}Field(${JSON.stringify(options, null, 6)}),\n`
    }

    code += `    ]\n`
    code += `  })\n`
    code += `  app.save(collection)\n`
    code += `}, (app) => {\n`
    code += `  app.delete(app.findCollectionByNameOrId("${definition.name}"))\n`
    code += `})\n`

    return code
  }
}

// Agent usage - Create posts collection
const creator = new CollectionCreator(pb)

const postsDefinition: CollectionDefinition = {
  name: 'posts',
  type: 'base',
  fields: [
    { name: 'title', type: 'text', required: true, max: 255 },
    { name: 'content', type: 'editor', required: true },
    { name: 'published', type: 'bool', required: false }
  ]
}

// Generate migration code (agent sends to developer)
const migrationCode = creator.generateMigrationCode(postsDefinition)
console.log('Generated migration:')
console.log(migrationCode)
```

---

## Agent Task: Query Records with Type Safety

**Goal**: Query records with full TypeScript type checking

```typescript
// agent-tools/record-query.ts

import PocketBase from 'pocketbase'

interface QueryOptions {
  filter?: string
  sort?: string
  limit?: number
  page?: number
  expand?: string
}

class TypeSafeQuery<T extends Record<string, any>> {
  constructor(
    private pb: PocketBase,
    private collectionName: string
  ) {}

  /**
   * List records with filtering
   */
  async list(options?: QueryOptions): Promise<T[]> {
    try {
      const result = await this.pb.collection(this.collectionName).getList<T>(
        options?.page || 1,
        options?.limit || 50,
        {
          filter: options?.filter,
          sort: options?.sort,
          expand: options?.expand
        }
      )
      return result.items
    } catch (error) {
      throw new Error(`Failed to list ${this.collectionName}: ${error}`)
    }
  }

  /**
   * Get single record
   */
  async get(id: string, options?: { expand?: string }): Promise<T> {
    try {
      return await this.pb.collection(this.collectionName).getOne<T>(id, {
        expand: options?.expand
      })
    } catch (error) {
      throw new Error(`Failed to get ${this.collectionName}/${id}: ${error}`)
    }
  }

  /**
   * Get first record matching filter
   */
  async first(filter: string): Promise<T | null> {
    try {
      return await this.pb.collection(this.collectionName).getFirstListItem<T>(filter)
    } catch (error) {
      return null
    }
  }

  /**
   * Create record
   */
  async create(data: Partial<T>): Promise<T> {
    try {
      return await this.pb.collection(this.collectionName).create<T>(data)
    } catch (error) {
      throw new Error(`Failed to create ${this.collectionName}: ${error}`)
    }
  }

  /**
   * Update record
   */
  async update(id: string, data: Partial<T>): Promise<T> {
    try {
      return await this.pb.collection(this.collectionName).update<T>(id, data)
    } catch (error) {
      throw new Error(`Failed to update ${this.collectionName}/${id}: ${error}`)
    }
  }

  /**
   * Delete record
   */
  async delete(id: string): Promise<void> {
    try {
      await this.pb.collection(this.collectionName).delete(id)
    } catch (error) {
      throw new Error(`Failed to delete ${this.collectionName}/${id}: ${error}`)
    }
  }

  /**
   * Count records matching filter
   */
  async count(filter?: string): Promise<number> {
    try {
      const result = await this.pb.collection(this.collectionName).getList(1, 1, {
        filter: filter
      })
      return result.totalItems
    } catch {
      return 0
    }
  }
}

// Agent usage with TypeScript
interface BlogPost {
  id: string
  title: string
  content: string
  author: string
  published: boolean
  created: string
  updated: string
}

const postsQuery = new TypeSafeQuery<BlogPost>(pb, 'posts')

// List published posts
const published = await postsQuery.list({
  filter: 'published = true',
  sort: '-created',
  limit: 10
})

// Get single post with author expanded
const post = await postsQuery.get('POST_ID', {
  expand: 'author'
})

// Create new post
const newPost = await postsQuery.create({
  title: 'New Post',
  content: 'Content here',
  author: 'USER_ID',
  published: false
})

// Count total posts
const total = await postsQuery.count('published = true')
console.log(`Total published posts: ${total}`)
```

---

## Agent Task: Validate and Migrate

**Goal**: Safely propose and execute schema changes

```typescript
// agent-tools/safe-migration.ts

interface MigrationOperation {
  type: 'createCollection' | 'addField' | 'removeField' | 'modifyField'
  collectionName: string
  fieldName?: string
  definition?: any
}

class SafeMigrationExecutor {
  constructor(private pb: PocketBase) {}

  /**
   * Validate migration operations
   */
  async validateOperations(operations: MigrationOperation[]): Promise<{
    valid: boolean
    errors: string[]
    warnings: string[]
  }> {
    const errors: string[] = []
    const warnings: string[] = []

    for (const op of operations) {
      // Validate collection name format
      if (!/^[a-z_][a-z0-9_]*$/.test(op.collectionName)) {
        errors.push(`Invalid collection name: '${op.collectionName}'`)
        continue
      }

      // Check if collection exists
      const exists = await this.collectionExists(op.collectionName)

      if (op.type === 'createCollection' && exists) {
        errors.push(`Collection '${op.collectionName}' already exists`)
      }

      if ((op.type === 'addField' || op.type === 'removeField' || op.type === 'modifyField') && !exists) {
        errors.push(`Collection '${op.collectionName}' does not exist`)
      }

      // Validate field operations
      if (op.fieldName) {
        if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(op.fieldName)) {
          errors.push(`Invalid field name: '${op.fieldName}'`)
        }

        if (op.type === 'addField') {
          const fieldExists = await this.fieldExists(op.collectionName, op.fieldName)
          if (fieldExists) {
            warnings.push(`Field '${op.fieldName}' already exists in '${op.collectionName}'`)
          }
        }

        if (op.type === 'removeField') {
          const fieldExists = await this.fieldExists(op.collectionName, op.fieldName)
          if (!fieldExists) {
            errors.push(`Field '${op.fieldName}' does not exist in '${op.collectionName}'`)
          }
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings
    }
  }

  /**
   * Generate migration code from operations
   */
  generateMigrationCode(operations: MigrationOperation[]): string {
    let code = `/// <reference path="../pb_data/types.d.ts" />\n\n`
    code += `migrate((app) => {\n`

    for (const op of operations) {
      if (op.type === 'createCollection') {
        code += this.generateCreateCollectionCode(op)
      } else if (op.type === 'addField') {
        code += this.generateAddFieldCode(op)
      } else if (op.type === 'removeField') {
        code += this.generateRemoveFieldCode(op)
      }
    }

    code += `}, (app) => {\n`
    code += `  // Rollback\n`
    
    // Generate rollback in reverse order
    for (const op of [...operations].reverse()) {
      if (op.type === 'createCollection') {
        code += `  app.delete(app.findCollectionByNameOrId("${op.collectionName}"))\n`
      } else if (op.type === 'addField') {
        code += `  let collection = app.findCollectionByNameOrId("${op.collectionName}")\n`
        code += `  collection.fields.remove("${op.fieldName}")\n`
        code += `  app.save(collection)\n`
      }
    }
    
    code += `})\n`
    return code
  }

  private generateCreateCollectionCode(op: MigrationOperation): string {
    // Simplified - in real use would generate full field definitions
    return `  let ${op.collectionName} = new Collection({\n`
      + `    type: "base",\n`
      + `    name: "${op.collectionName}",\n`
      + `    fields: [\n`
      + `    ]\n`
      + `  })\n`
      + `  app.save(${op.collectionName})\n`
  }

  private generateAddFieldCode(op: MigrationOperation): string {
    return `  let collection = app.findCollectionByNameOrId("${op.collectionName}")\n`
      + `  collection.fields.add(new TextField(${JSON.stringify(op.definition)}))\n`
      + `  app.save(collection)\n`
  }

  private generateRemoveFieldCode(op: MigrationOperation): string {
    return `  let collection = app.findCollectionByNameOrId("${op.collectionName}")\n`
      + `  collection.fields.remove("${op.fieldName}")\n`
      + `  app.save(collection)\n`
  }

  private async collectionExists(name: string): Promise<boolean> {
    try {
      await this.pb.collections.getOne(name)
      return true
    } catch {
      return false
    }
  }

  private async fieldExists(collectionName: string, fieldName: string): Promise<boolean> {
    try {
      const collection = await this.pb.collections.getOne(collectionName)
      return collection.fields.some(f => f.name === fieldName)
    } catch {
      return false
    }
  }
}

// Agent usage
const executor = new SafeMigrationExecutor(pb)

const operations: MigrationOperation[] = [
  {
    type: 'addField',
    collectionName: 'posts',
    fieldName: 'slug',
    definition: { name: 'slug', type: 'text', required: true }
  }
]

// Validate first
const validation = await executor.validateOperations(operations)
if (!validation.valid) {
  console.error('Validation errors:', validation.errors)
} else {
  console.log('Valid migration')
  const code = executor.generateMigrationCode(operations)
  console.log('Generated migration code:\n', code)
}
```

---

## Agent Communication Protocol

### Schema Query Request
```typescript
{
  "type": "schema_query",
  "action": "describe_collection",
  "params": {
    "collectionName": "posts"
  }
}
```

### Schema Query Response
```typescript
{
  "status": "success",
  "data": {
    "name": "posts",
    "fields": [
      { "name": "title", "type": "text", "required": true },
      { "name": "content", "type": "editor", "required": true }
    ]
  }
}
```

### Migration Proposal
```typescript
{
  "type": "migration_proposal",
  "operations": [
    {
      "type": "addField",
      "collectionName": "posts",
      "fieldName": "slug",
      "definition": { "name": "slug", "type": "text" }
    }
  ]
}
```

### Record Query
```typescript
{
  "type": "record_query",
  "collection": "posts",
  "action": "list",
  "params": {
    "filter": "published = true",
    "sort": "-created",
    "limit": 10
  }
}
```

---

## Error Handling for Agents

```typescript
interface AgentError {
  code: string
  message: string
  details?: Record<string, any>
}

class AgentErrorHandler {
  static handle(error: unknown): AgentError {
    if (error instanceof Error) {
      if ('status' in error) {
        return {
          code: `HTTP_${(error as any).status}`,
          message: error.message,
          details: (error as any).data
        }
      }
      return {
        code: 'UNKNOWN_ERROR',
        message: error.message
      }
    }

    return {
      code: 'UNKNOWN_ERROR',
      message: 'An unknown error occurred'
    }
  }

  static isValidationError(error: AgentError): boolean {
    return error.code.startsWith('VALIDATION_')
  }

  static isNotFoundError(error: AgentError): boolean {
    return error.code === 'HTTP_404'
  }

  static isAuthError(error: AgentError): boolean {
    return error.code === 'HTTP_401' || error.code === 'HTTP_403'
  }
}
```

---

## Key Principles for LLM Agents

1. **Always Validate First**: Check schema before proposing changes
2. **Generate, Don't Execute**: Produce migration code for human review
3. **Type Everything**: Use TypeScript generics for all queries
4. **Handle Errors**: Catch and report issues clearly
5. **Document Intent**: Every operation should explain why
6. **Test Locally**: Validate migrations in safe environment
7. **Atomic Operations**: Use transactions for related changes
8. **Version Control**: All schemas and migrations in git
9. **Reversible Changes**: Always include rollback logic
10. **Clear Communication**: Use structured request/response formats
