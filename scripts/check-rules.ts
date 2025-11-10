#!/usr/bin/env bun

/**
 * Script to check current collection rules
 * Run with: bun run scripts/check-rules.ts
 */

import PocketBase from "pocketbase";

const PB_URL = process.env.VITE_PB_URL || "http://127.0.0.1:8090";
const pb = new PocketBase(PB_URL);

async function checkRules() {
  // Login as admin would be needed, but let's try without auth
  try {
    const collections = await pb.collections.getFullList();
    const users = collections.find((c) => c.name === "users");

    if (users) {
      console.log("📋 Users Collection Rules:\n");
      console.log(`List Rule:   ${users.listRule ?? "null (no access)"}`);
      console.log(`View Rule:   ${users.viewRule ?? "null (no access)"}`);
      console.log(`Create Rule: ${users.createRule ?? "null (no access)"}`);
      console.log(`Update Rule: ${users.updateRule ?? "null (no access)"}`);
      console.log(`Delete Rule: ${users.deleteRule ?? "null (no access)"}`);
    }
  } catch (_e) {
    console.log("❌ Cannot fetch collection info (need admin auth)");
    console.log(
      "To verify rules manually, visit: http://127.0.0.1:8090/_/collections?collectionId=users"
    );
  }
}

checkRules().catch(console.error);
