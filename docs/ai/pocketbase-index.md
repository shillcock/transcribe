# PocketBase Documentation Index

Quick reference guide to all PocketBase documentation in this project.

All PocketBase docs are located in [`docs/ai/pocketbase/`](./pocketbase/)

---

## 🚀 Start Here

**New to PocketBase in this project?** Read these in order:

1. **[migrations.md](./pocketbase/migrations.md)** - **START HERE** for creating/managing database schema
2. **[collection-rules.md](./pocketbase/collection-rules.md)** - Security rules for collections
3. **[summary.md](./pocketbase/summary.md)** - High-level overview

---

## 📚 Core Documentation

### Database & Schema

- **[migrations.md](./pocketbase/migrations.md)**
  - ✅ **Critical**: Correct field definition syntax (v0.23+)
  - How migrations work & auto-apply
  - Creating collections with fields (plain JSON objects)
  - Field type reference (text, relation, select, number, bool, date)
  - Common mistakes & troubleshooting
  - **Read this first** when creating database schema

- **[collection-rules.md](./pocketbase/collection-rules.md)**
  - Security rules syntax & patterns
  - User authentication rules
  - Collection-level permissions (list, view, create, update, delete)
  - Common rule patterns & examples
  - Testing collection rules

### JavaScript Hooks & API

- **[custom-api-routes.md](./pocketbase/custom-api-routes.md)** ⭐
  - **Complete guide** to authenticated custom API endpoints
  - `routerAdd` vs `routerUse` patterns
  - Authentication middleware (`$apis.requireAuth()`)
  - Accessing `e.auth` and `e.requestInfo()`
  - Environment variable loading
  - curl and testing examples
  - **Read when**: Creating custom authenticated API routes

- **[hooks-quirks.md](./pocketbase/hooks-quirks.md)**
  - JavaScript VM scoping issues & solutions
  - `globalThis` for shared state
  - Hook types (`onRecordAuthRequest`, `routerUse`, etc.)
  - Router middleware vs event hooks
  - Rate limiting & middleware patterns
  - **Read when**: Debugging hook behavior or scoping issues

- **[js-guide.md](./pocketbase/js-guide.md)**
  - JavaScript patterns for PocketBase
  - Client-side SDK usage
  - Record operations (CRUD)
  - Real-time subscriptions
  - **Read when**: Building frontend features

### TypeScript & Type Safety

- **[typescript-agents.md](./pocketbase/typescript-agents.md)**
  - LLM agent guide for working with PocketBase
  - Schema introspection
  - Type generation from schema
  - Safe migration execution
  - Agent communication protocols
  - **Read when**: Building AI agents or tools that interact with PocketBase

- **[typescript.md](./pocketbase/typescript.md)**
  - TypeScript-specific patterns
  - Type-safe queries
  - Generated types usage
  - **Read when**: Writing TypeScript code against PocketBase

### Examples & Patterns

- **[llm-examples.md](./pocketbase/llm-examples.md)**
  - Real-world migration examples
  - E-commerce schema patterns
  - Blog platform examples
  - Multi-collection setups
  - **Read when**: Need migration examples or patterns

### Deployment

- **[cli-deployment.md](./pocketbase/cli-deployment.md)**
  - Production deployment guide
  - CLI commands reference
  - Environment setup
  - **Read when**: Deploying to production

### High-Level Overview

- **[summary.md](./pocketbase/summary.md)**
  - What is PocketBase?
  - Core concepts
  - When to use it
  - Architecture overview
  - **Read when**: Need quick overview or intro

---

## 🎯 Quick Lookup Table

| I want to... | Read this document |
|--------------|-------------------|
| Create a new collection | [migrations.md](./pocketbase/migrations.md#field-definition-syntax-critical) |
| Add fields to a collection | [migrations.md](./pocketbase/migrations.md#field-type-reference) |
| Set security rules | [collection-rules.md](./pocketbase/collection-rules.md) |
| Fix "empty collection" bug | [migrations.md](./pocketbase/migrations.md#-wrong-syntax-will-create-empty-collections) |
| Create API endpoints | [hooks-quirks.md](./pocketbase/hooks-quirks.md#router-middleware-routeruse) |
| Build frontend features | [js-guide.md](./pocketbase/js-guide.md) |
| Use TypeScript types | [typescript.md](./pocketbase/typescript.md) |
| See real examples | [llm-examples.md](./pocketbase/llm-examples.md) |
| Deploy to production | [cli-deployment.md](./pocketbase/cli-deployment.md) |
| Understand architecture | [summary.md](./pocketbase/summary.md) |

---

## ⚠️ Common Pitfalls & Solutions

### "My migration creates empty collections with no fields!"

**Solution**: See [migrations.md - Field Definition Syntax](./pocketbase/migrations.md#field-definition-syntax-critical)

- Use plain JSON objects in `fields` array (not `new TextField()`)
- Properties go directly on field objects (not in `options`)
- Use `fields:` not `schema:`

### "Shared variables not accessible in middleware"

**Solution**: See [hooks-quirks.md - Scoping Issues](./pocketbase/hooks-quirks.md#scoping-issues)

- Use `globalThis` for shared state
- Always check `typeof globalThis.varName === "undefined"` before using

### "Collection rules not working"

**Solution**: See [collection-rules.md](./pocketbase/collection-rules.md)

- Check rule syntax (e.g., `user = @request.auth.id` not `@request.auth.id = user.id`)
- Verify fields exist before referencing in rules
- Test rules with actual API calls

---

## 📝 Documentation Guidelines

When adding new PocketBase documentation:

1. **Update this index** with description and "Read when" guidance
2. **Add to Quick Lookup Table** if it solves a common task
3. **Cross-reference** related documents
4. **Include working examples** - copy-paste ready code
5. **Mark version-specific** content (e.g., "v0.23+" warnings)

---

## 🔗 External Resources

- [Official PocketBase Docs](https://pocketbase.io/docs/)
- [PocketBase JavaScript VM Reference](https://pocketbase.io/jsvm/)
- [PocketBase GitHub](https://github.com/pocketbase/pocketbase)
- [PocketBase Discord](https://discord.gg/pocketbase)

---

Last updated: 2025-11-09
