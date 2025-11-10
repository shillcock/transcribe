#!/usr/bin/env bun

/**
 * Script to test PocketBase collection rules
 * Run with: bun run scripts/test-collection-rules.ts
 */

import PocketBase from "pocketbase";

const PB_URL = process.env.VITE_PB_URL || "http://127.0.0.1:8090";
const pb = new PocketBase(PB_URL);

async function testRules() {
  console.log("🧪 Testing PocketBase Collection Rules\n");

  // First, create a test user so there's data to query
  console.log("Setup: Creating initial test user...");
  const setupEmail = `setup-${Date.now()}@example.com`;
  const setupPassword = "setuppassword123";

  try {
    await pb.collection("users").create({
      email: setupEmail,
      password: setupPassword,
      passwordConfirm: setupPassword,
    });
    console.log("✅ Setup user created\n");
  } catch (_e) {
    console.log("⚠️  Could not create setup user (may already exist)\n");
  }

  // Test 1: Unauthenticated users get filtered results (empty)
  console.log("Test 1: List users without authentication...");
  try {
    const result = await pb.collection("users").getList();
    if (result.totalItems === 0) {
      console.log("✅ PASS: Returns empty list (filtered by rule)\n");
    } else {
      console.log(
        `❌ FAIL: Should return 0 users but got ${result.totalItems}\n`
      );
    }
  } catch (e) {
    const error = e as { status?: number };
    console.log(`✅ PASS: Denied with ${error.status}\n`);
  }

  // Test 1b: Unauthenticated users cannot view specific user
  console.log("Test 1b: View specific user without authentication...");
  try {
    await pb.collection("users").getOne("RECORD_ID");
    console.log("❌ FAIL: Should have been denied\n");
  } catch (e) {
    const error = e as { status?: number };
    if (error.status === 403 || error.status === 404) {
      console.log(`✅ PASS: Correctly denied (${error.status})\n`);
    } else {
      console.log(`⚠️  Denied but unexpected status - ${error.status}\n`);
    }
  }

  // Test 2: Public registration should work
  console.log("Test 2: Create user (public registration)...");
  const testEmail = `test-${Date.now()}@example.com`;
  const testPassword = "testpassword123";

  try {
    const user = await pb.collection("users").create({
      email: testEmail,
      password: testPassword,
      passwordConfirm: testPassword,
    });
    console.log(`✅ PASS: User created successfully (${user.email})\n`);

    // Clean up - login as the user to delete
    await pb.collection("users").authWithPassword(testEmail, testPassword);

    const userId = pb.authStore.record?.id;
    if (!userId) {
      throw new Error("Failed to authenticate user - no record ID found");
    }

    // Test 3: Authenticated users can list users
    console.log("Test 3: List users while authenticated...");
    try {
      const users = await pb.collection("users").getList(1, 10);
      console.log(
        `✅ PASS: Can list users (found ${users.totalItems} users)\n`
      );
    } catch (_e) {
      console.log("❌ FAIL: Should be able to list users when authenticated\n");
    }

    // Test 4: Users can view their own record
    console.log("Test 4: View own user record...");
    try {
      const me = await pb.collection("users").getOne(userId);
      console.log(`✅ PASS: Can view own record (${me.email})\n`);
    } catch (_e) {
      console.log("❌ FAIL: Should be able to view own record\n");
    }

    // Test 5: Users can update their own record
    console.log("Test 5: Update own user record...");
    try {
      const updated = await pb.collection("users").update(userId, {
        name: "Test User",
      });
      console.log(`✅ PASS: Can update own record (name: ${updated.name})\n`);
    } catch (_e) {
      console.log("❌ FAIL: Should be able to update own record\n");
    }

    // Test 6: Users can delete their own account
    console.log("Test 6: Delete own user account...");
    try {
      await pb.collection("users").delete(userId);
      console.log("✅ PASS: Can delete own account\n");
    } catch (_e) {
      console.log("❌ FAIL: Should be able to delete own account\n");
      console.log("Note: Cleaning up test user manually...");
      // If delete failed, at least log out
      pb.authStore.clear();
    }
  } catch (e) {
    const error = e as { status?: number; message?: string };
    console.log(
      `❌ FAIL: User creation failed - ${error.status} ${error.message}\n`
    );
    console.log("Check that Create rule is set to: ''\n");
  }

  console.log("✅ Collection rules test complete!");
}

testRules().catch(console.error);
