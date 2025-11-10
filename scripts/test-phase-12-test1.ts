import PocketBase from "pocketbase";

const PB_URL = process.env.VITE_PB_URL || "http://127.0.0.1:8090";
const pb = new PocketBase(PB_URL);

const TEST_USER_EMAIL = "test@example.com";
const TEST_USER_PASSWORD = "password1234";

async function testSuccessfulLogin() {
  console.log("🧪 Test 1: Successful Login with Valid Credentials\n");

  // Clear any existing auth state
  pb.authStore.clear();

  try {
    console.log(`Attempting login with: ${TEST_USER_EMAIL}`);
    const authData = await pb
      .collection("users")
      .authWithPassword(TEST_USER_EMAIL, TEST_USER_PASSWORD);

    // Verify login succeeded
    if (pb.authStore.isValid && pb.authStore.record) {
      console.log("✅ PASSED: Login successful");
      console.log(`   User: ${authData.record.email}`);
      console.log(`   User ID: ${authData.record.id}`);
      console.log(
        `   Token: ${pb.authStore.token ? "Present ✓" : "Missing ✗"}`
      );
      console.log(
        `   Auth store valid: ${pb.authStore.isValid ? "Yes ✓" : "No ✗"}\n`
      );

      // Verify expected fields
      const checks = [
        {
          name: "Email matches",
          pass: authData.record.email === TEST_USER_EMAIL,
        },
        { name: "Token exists", pass: !!pb.authStore.token },
        { name: "Record exists", pass: !!pb.authStore.record },
        { name: "Auth store valid", pass: pb.authStore.isValid },
      ];

      console.log("Verification checks:");
      for (const check of checks) {
        console.log(`   ${check.pass ? "✅" : "❌"} ${check.name}`);
      }

      const allPassed = checks.every((check) => check.pass);
      if (allPassed) {
        console.log("\n✅ All checks passed! Test 1 is successful.");
        return true;
      }
      console.log("\n❌ Some checks failed.");
      return false;
    }
    console.log("❌ FAILED: Login succeeded but auth store invalid");
    console.log(`   Auth store valid: ${pb.authStore.isValid}`);
    console.log(`   Token: ${pb.authStore.token ? "Present" : "Missing"}`);
    console.log(`   Record: ${pb.authStore.record ? "Present" : "Missing"}\n`);
    return false;
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string; data?: unknown };
    console.log(`❌ FAILED: ${error.message || "Unknown error"}`);
    if (error.status) {
      console.log(`   Status: ${error.status}`);
    }
    if (error.data) {
      console.log("   Data:", error.data);
    }
    console.log();
    return false;
  }
}

async function main() {
  // Check if PocketBase is accessible
  try {
    await fetch(`${PB_URL}/api/health`);
  } catch {
    console.error("❌ Cannot connect to PocketBase. Is it running?");
    console.error(`   Expected URL: ${PB_URL}`);
    process.exit(1);
  }

  const passed = await testSuccessfulLogin();
  process.exit(passed ? 0 : 1);
}

main().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
