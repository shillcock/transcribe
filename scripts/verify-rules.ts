#!/usr/bin/env bun

/**
 * Script to verify collection rules using admin credentials
 * Run with: bun run scripts/verify-rules.ts
 */

import PocketBase from "pocketbase";

const PB_URL = process.env.VITE_PB_URL || "http://127.0.0.1:8090";
const pb = new PocketBase(PB_URL);

type RuleCheck = {
  name: string;
  actual: string | null | undefined;
  expected: string;
};

function checkRuleMatch(
  actual: string | null | undefined,
  expected: string
): boolean {
  return actual === expected;
}

function displayRules(users: {
  listRule?: string | null;
  viewRule?: string | null;
  createRule?: string | null;
  updateRule?: string | null;
  deleteRule?: string | null;
}): void {
  console.log("📋 Users Collection Rules:\n");
  console.log(`List Rule:   ${users.listRule ?? "null (no access)"}`);
  console.log(`View Rule:   ${users.viewRule ?? "null (no access)"}`);
  console.log(
    `Create Rule: ${users.createRule === "" ? '""' : (users.createRule ?? "null (no access)")}`
  );
  console.log(`Update Rule: ${users.updateRule ?? "null (no access)"}`);
  console.log(`Delete Rule: ${users.deleteRule ?? "null (no access)"}`);
}

function displayExpectedRules(): void {
  console.log("\n✅ Expected Rules:");
  console.log(`List:   @request.auth.id != ''`);
  console.log("View:   id = @request.auth.id");
  console.log(`Create: "" (empty string)`);
  console.log("Update: id = @request.auth.id");
  console.log("Delete: id = @request.auth.id");
}

function validateRules(users: {
  listRule?: string | null;
  viewRule?: string | null;
  createRule?: string | null;
  updateRule?: string | null;
  deleteRule?: string | null;
}): RuleCheck[] {
  return [
    {
      name: "List",
      actual: users.listRule,
      expected: "@request.auth.id != ''",
    },
    { name: "View", actual: users.viewRule, expected: "id = @request.auth.id" },
    { name: "Create", actual: users.createRule, expected: "" },
    {
      name: "Update",
      actual: users.updateRule,
      expected: "id = @request.auth.id",
    },
    {
      name: "Delete",
      actual: users.deleteRule,
      expected: "id = @request.auth.id",
    },
  ];
}

function reportValidation(checks: RuleCheck[]): void {
  const mismatches = checks.filter(
    (check) => !checkRuleMatch(check.actual, check.expected)
  );

  if (mismatches.length === 0) {
    console.log("\n✅ All rules match expected configuration!");
  } else {
    for (const mismatch of mismatches) {
      console.log(`\n⚠️  ${mismatch.name} rule mismatch!`);
    }
    console.log("\n⚠️  Some rules don't match - migration may not have applied");
  }
}

async function verifyRules() {
  console.log("🔐 Verifying PocketBase Collection Rules (Admin)\n");

  // Login as admin using env credentials
  const adminEmail = process.env.PB_ADMIN_EMAIL || "admin@example.com";
  const adminPassword = process.env.PB_ADMIN_PASSWORD || "0000000000";

  try {
    await pb.admins.authWithPassword(adminEmail, adminPassword);
    console.log(`✅ Logged in as admin: ${adminEmail}\n`);
  } catch (_e) {
    console.log("❌ Failed to login as admin");
    console.log("Make sure PB_ADMIN_EMAIL and PB_ADMIN_PASSWORD are set\n");
    process.exit(1);
  }

  // Fetch users collection
  try {
    const users = await pb.collections.getOne("users");

    displayRules(users);
    displayExpectedRules();

    const checks = validateRules(users);
    reportValidation(checks);
  } catch (_e) {
    console.log("❌ Failed to fetch users collection");
    console.error(_e);
  }
}

verifyRules().catch(console.error);
