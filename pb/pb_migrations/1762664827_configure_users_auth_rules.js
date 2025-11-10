/// <reference path="../pb_data/types.d.ts" />

/**
 * Migration: Configure Users Collection Auth Rules
 *
 * Sets up secure authentication rules for the users collection:
 * - List: Only authenticated users can list users
 * - View: Users can only view their own record
 * - Create: Public registration enabled
 * - Update: Users can only update their own record
 * - Delete: Users can delete their own account
 */
migrate(
  (app) => {
    const users = app.findCollectionByNameOrId("users");

    // List rule: Only authenticated users can list users
    users.listRule = "@request.auth.id != ''";

    // View rule: Users can only view their own record
    users.viewRule = "id = @request.auth.id";

    // Create rule: Public registration enabled (empty string = public)
    users.createRule = "";

    // Update rule: Users can only update their own record
    users.updateRule = "id = @request.auth.id";

    // Delete rule: Users can delete their own account
    users.deleteRule = "id = @request.auth.id";

    app.save(users);

    console.log("✅ Users collection auth rules configured successfully");
  },
  (app) => {
    // Rollback: Remove all rules (set to null = no access)
    const users = app.findCollectionByNameOrId("users");

    users.listRule = null;
    users.viewRule = null;
    users.createRule = null;
    users.updateRule = null;
    users.deleteRule = null;

    app.save(users);

    console.log("⏮️  Users collection auth rules rolled back");
  }
);
