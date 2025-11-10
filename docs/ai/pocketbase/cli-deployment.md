# PocketBase Migrations: CLI Reference & Deployment Workflow

---

## CLI Commands

### Creating Migrations

```bash
# Create a blank migration file
./pocketbase migrate create "my_migration_name"

# Output: pb_migrations/1700000001_my_migration_name.js
```

### Applying Migrations

```bash
# Automatically apply unapplied migrations on startup (default)
./pocketbase serve

# Manually apply migrations
./pocketbase migrate up

# Apply specific number of migrations
./pocketbase migrate up 1
./pocketbase migrate up 5
```

### Reverting Migrations

```bash
# Revert last migration
./pocketbase migrate down

# Revert last N migrations
./pocketbase migrate down 1
./pocketbase migrate down 3
./pocketbase migrate down 5
```

### Migration History

```bash
# Sync migration history with actual migration files
# Removes entries for deleted migration files
./pocketbase migrate history-sync

# This is useful after manually deleting or squashing migration files
```

### Collection Snapshots

```bash
# Generate a migration from current collection state
./pocketbase migrate collections

# Creates a migration that imports the current schema
# Useful for setting up new environments
```

---

## Development Workflow

### Local Development

```bash
# 1. Start PocketBase (automatically applies new migrations)
./pocketbase serve

# 2. Make schema changes in the Dashboard or create migrations

# 3. Create migration from changes
./pocketbase migrate create "add_user_fields"

# 4. Edit pb_migrations/*.js file with actual code
# (PocketBase might auto-generate this)

# 5. Restart server to apply
# (Ctrl+C, then ./pocketbase serve again)

# 6. Verify changes in Dashboard or via API

# 7. If migration is wrong, revert it
./pocketbase migrate down 1

# 8. Fix and reapply
./pocketbase serve
```

### Cleaning Up Development History

```bash
# After multiple test migrations, clean up history
# First, delete intermediate migration files you don't need
rm pb_migrations/1700000005_test_*.js
rm pb_migrations/1700000006_test_*.js

# Then sync history to match remaining files
./pocketbase migrate history-sync

# This keeps your migration history clean for production
```

### Testing Migrations

```bash
# 1. Backup your current database
cp -r pb_data pb_data_backup_$(date +%Y%m%d_%H%M%S)

# 2. Test migration
./pocketbase serve

# 3. Verify changes work correctly

# 4. If everything looks good, commit
git add pb_migrations/
git commit -m "Add feature X schema changes"

# 5. If not, restore backup
rm -rf pb_data
mv pb_data_backup_* pb_data
./pocketbase serve

# Fix migration
./pocketbase migrate down 1
```

---

## Team Workflow (Git-Based)

### Setting Up Shared Migrations

```bash
# .gitignore
pb_data/        # Never commit actual data
pb_logs/        # Never commit logs
pb_hook.pb.js   # Optional: exclude until ready

# DO commit these:
pb_migrations/  # All migrations
pb_hooks/       # Hook code (optional)
.env            # Don't commit with secrets!
```

### Developer A: Making Changes

```bash
# 1. Pull latest changes
git pull

# 2. Start development
./pocketbase serve

# 3. Make schema changes via Dashboard

# 4. Create migration file
./pocketbase migrate create "add_article_collection"

# 5. The file might be auto-generated, or manually write it

# 6. Commit
git add pb_migrations/
git commit -m "Add article collection with author and tags"
git push
```

### Developer B: Applying Changes

```bash
# 1. Pull latest changes
git pull

# 2. New migration files now exist
ls pb_migrations/
# Shows: 1700000050_add_article_collection.js

# 3. Start PocketBase (migrations auto-apply)
./pocketbase serve

# 4. Changes are now live locally
```

### Handling Merge Conflicts

If two developers create migrations at the same time:

```bash
# Git will show conflicts in migration files
# Resolve by renaming migrations with different timestamps

# Developer A's migration: pb_migrations/1700000050_feature_a.js
# Developer B's migration: pb_migrations/1700000050_feature_b.js
# Conflict! Both have same timestamp

# Solution: Rename one of them
mv pb_migrations/1700000050_feature_b.js pb_migrations/1700000051_feature_b.js

git add pb_migrations/
git commit -m "Resolve migration timestamp conflict"

# Restart server
./pocketbase serve
```

---

## Production Deployment

### Pre-Deployment Checklist

```bash
# 1. Create backup of production database
# (Do this manually or via hosting provider)

# 2. Test migrations locally with production data copy
./pocketbase serve

# 3. Verify all migrations are in pb_migrations/
ls pb_migrations/ | wc -l
# Make sure all expected migrations are there

# 4. Check Git status
git status
# Should only show pb_migrations/ changes (plus pb_hooks/ if used)

# 5. Verify migrations have proper up/down functions
grep -n "migrate(" pb_migrations/*.js | head
grep -n "}, (" pb_migrations/*.js | head
```

### Docker Deployment

```dockerfile
# Dockerfile
FROM golang:1.21-alpine AS builder
RUN apk add --no-cache git
WORKDIR /app
RUN go install github.com/pocketbase/pocketbase/cmd/pocketbase@latest

FROM alpine:latest
RUN apk add --no-cache ca-certificates
WORKDIR /app

# Copy migration files into container
COPY pb_migrations/ ./pb_migrations/
COPY pb_hooks/ ./pb_hooks/

# Copy PocketBase binary
COPY --from=builder /root/go/bin/pocketbase ./

# Copy hooks if using JavaScript extensions
COPY pb_hook.pb.js ./

EXPOSE 8090
CMD ["./pocketbase", "serve", "--http=0.0.0.0:8090"]
```

### Docker Compose Deployment

```yaml
# docker-compose.yml
version: '3.8'

services:
  pocketbase:
    build: .
    ports:
      - "8090:8090"
    volumes:
      - ./pb_data:/app/pb_data
      - ./pb_migrations:/app/pb_migrations
      - ./pb_hooks:/app/pb_hooks
    environment:
      - POCKETBASE_ENCRYPTION_ENV=prod_secret_key
    restart: unless-stopped

  # Optional: nginx reverse proxy
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./certs:/etc/nginx/certs:ro
    depends_on:
      - pocketbase
    restart: unless-stopped
```

### Vercel Deployment (Node.js)

```bash
# package.json
{
  "name": "my-pocketbase-app",
  "scripts": {
    "build": "bun install",
    "start": "pocketbase serve --http=0.0.0.0:$PORT"
  },
  "dependencies": {
    "pocketbase": "^1.0.0"
  }
}

# vercel.json
{
  "buildCommand": "bun run build",
  "outputDirectory": ".",
  "regions": ["iad1"],
  "env": {
    "PB_ENCRYPTION_ENV": "@pb_encryption_key"
  }
}
```

---

## Monitoring & Debugging

### View Migration Status

```bash
# Check which migrations have been applied
# Query the _migrations table via API or Dashboard
curl http://localhost:8090/api/collections/_migrations/records
```

### Check Database State

```bash
# Using SQLite CLI
sqlite3 pb_data/data.db

# View all tables
.tables

# View table schema
.schema posts

# View collection definitions
SELECT id, name, type, fields FROM _collections;

# Exit
.quit
```

### Common Issues & Solutions

**Issue: Migration didn't apply**
```bash
# Solution: Check if it's already applied
./pocketbase migrate history-sync

# Then try again
./pocketbase serve

# Check logs
cat pb_logs/*.log | grep -i error
```

**Issue: Migration file syntax error**
```bash
# Solution: JavaScript in migration files must be valid
# Check syntax by:
node -c pb_migrations/1700000001_migration.js

# Fix and restart
./pocketbase serve
```

**Issue: Unique constraint violation during migration**
```bash
# Solution: Migration failed due to duplicate data
# Add data check in migration:

migrate((app) => {
  let collection = app.findCollectionByNameOrId("posts")

  // Check if field already exists
  try {
    collection.fields.getByName("slug")
    // Already exists, skip
  } catch {
    // Doesn't exist, add it
    collection.fields.add(new TextField({ name: "slug" }))
    app.save(collection)
  }
})
```

**Issue: Need to rollback in production**
```bash
# 1. Stop PocketBase
# (depends on your deployment method)

# 2. Restore backup
# (have one ready!)

# 3. Delete problematic migration from pb_migrations/
rm pb_migrations/1700000099_problematic_migration.js

# 4. Sync history
./pocketbase migrate history-sync

# 5. Restart
./pocketbase serve

# 6. Investigate what went wrong
# 7. Create a new fixed migration
./pocketbase migrate create "fix_previous_migration"
```

---

## Automation Scripts

### Auto-Backup Script

```bash
#!/bin/bash
# backup.sh

BACKUP_DIR="./backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_PATH="$BACKUP_DIR/pb_data_$TIMESTAMP"

mkdir -p "$BACKUP_DIR"

# Backup if PocketBase is running
if pgrep -f "pocketbase serve" > /dev/null; then
  cp -r pb_data "$BACKUP_PATH"
  echo "Backup created: $BACKUP_PATH"
  
  # Keep only last 10 backups
  ls -t "$BACKUP_DIR" | tail -n +11 | xargs -I {} rm -rf "$BACKUP_DIR/{}"
else
  echo "PocketBase not running, skipping backup"
fi
```

### Migration Validation Script

```bash
#!/bin/bash
# validate-migrations.sh

echo "Validating migrations..."

for file in pb_migrations/*.js; do
  if ! node -c "$file" 2>/dev/null; then
    echo "âŒ Syntax error in: $file"
    exit 1
  fi
  
  if ! grep -q "migrate(" "$file"; then
    echo "âŒ Missing migrate() call in: $file"
    exit 1
  fi
done

echo "âœ… All migrations validated"
```

### Continuous Integration (GitHub Actions)

```yaml
# .github/workflows/test-migrations.yml
name: Test Migrations

on:
  pull_request:
    paths:
      - 'pb_migrations/**'

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Validate JavaScript syntax
        run: |
          for file in pb_migrations/*.js; do
            node -c "$file"
          done
      
      - name: Check for migrate() calls
        run: |
          for file in pb_migrations/*.js; do
            if ! grep -q "migrate(" "$file"; then
              echo "Missing migrate() in $file"
              exit 1
            fi
          done
      
      - name: Download PocketBase
        run: |
          wget https://github.com/pocketbase/pocketbase/releases/download/v0.23.3/pocketbase_0.23.3_linux_amd64.zip
          unzip pocketbase_0.23.3_linux_amd64.zip
      
      - name: Test migrations apply
        run: |
          ./pocketbase serve > /dev/null 2>&1 &
          PID=$!
          sleep 2
          
          # Test that PocketBase started without errors
          if ! kill -0 $PID 2>/dev/null; then
            echo "PocketBase failed to start"
            exit 1
          fi
          
          kill $PID
```

---

## Quick Reference

| Task | Command |
|------|---------|
| Create migration | `./pocketbase migrate create "name"` |
| Apply migrations | `./pocketbase serve` |
| Apply specific migration | `./pocketbase migrate up 1` |
| Revert last migration | `./pocketbase migrate down` |
| Revert 3 migrations | `./pocketbase migrate down 3` |
| Sync history | `./pocketbase migrate history-sync` |
| Generate from schema | `./pocketbase migrate collections` |
| Start server | `./pocketbase serve` |
| Start on port 3000 | `./pocketbase serve --http=0.0.0.0:3000` |
| Database query | `sqlite3 pb_data/data.db` |
| View migrations table | `SELECT * FROM _migrations;` |
| List all tables | `.tables` (in sqlite3) |

---

## Key Principles for Production

1. **Always backup before major changes**
2. **Test migrations locally with realistic data**
3. **Keep migration files in version control**
4. **Use descriptive migration names**
5. **Include rollback logic**
6. **Document complex migrations**
7. **Monitor migration execution**
8. **Have a rollback plan**
9. **Use transactions for multi-step operations**
10. **Communicate schema changes with team**
