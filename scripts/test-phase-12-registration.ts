import PocketBase from "pocketbase";

const PB_URL = process.env.VITE_PB_URL || "http://127.0.0.1:8090";
const pb = new PocketBase(PB_URL);

// Generate unique email for each test run
const timestamp = Date.now();
const TEST_USER_EMAIL = `test-reg-${timestamp}@example.com`;
const TEST_USER_PASSWORD = "password1234";

async function testSuccessfulRegistration() {
  console.log("🧪 Test 1: Successful Registration\n");

  // Clear any existing auth state
  pb.authStore.clear();

  try {
    console.log(`Attempting registration with: ${TEST_USER_EMAIL}`);

    // Step 1: Create the user (matches UI flow)
    await pb.collection("users").create({
      email: TEST_USER_EMAIL,
      password: TEST_USER_PASSWORD,
      passwordConfirm: TEST_USER_PASSWORD,
    });

    // Step 2: Auto-login after registration (matches UI flow)
    const authData = await pb
      .collection("users")
      .authWithPassword(TEST_USER_EMAIL, TEST_USER_PASSWORD);

    // Verify registration and auto-login succeeded
    if (authData?.record?.id && pb.authStore.isValid) {
      const record = authData.record;
      console.log("✅ PASSED: Registration successful");
      console.log(`   User: ${record.email}`);
      console.log(`   User ID: ${record.id}`);
      console.log(`   Created: ${record.created}`);
      console.log(`   Auto-login: ${pb.authStore.isValid ? "Yes ✓" : "No ✗"}`);
      console.log(
        `   Token: ${pb.authStore.token ? "Present ✓" : "Missing ✗"}\n`
      );

      // Verify expected fields
      const checks = [
        {
          name: "Email matches",
          pass: record.email === TEST_USER_EMAIL,
        },
        { name: "User ID exists", pass: !!record.id },
        { name: "Created timestamp exists", pass: !!record.created },
        { name: "Auto-login successful", pass: pb.authStore.isValid },
        { name: "Auth token present", pass: !!pb.authStore.token },
      ];

      console.log("Verification checks:");
      for (const check of checks) {
        console.log(`   ${check.pass ? "✅" : "❌"} ${check.name}`);
      }

      const allPassed = checks.every((check) => check.pass);
      if (allPassed) {
        console.log("\n✅ All checks passed! Test 1 is successful.");
        return { success: true, userId: record.id };
      }
      console.log("\n❌ Some checks failed.");
      return { success: false };
    }
    console.log("❌ FAILED: Registration succeeded but auto-login failed");
    return { success: false };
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
    return { success: false };
  }
}

async function testAutoLoginAfterRegistration() {
  console.log("\n🧪 Test 2: Auto-Login After Registration\n");

  // Clear any existing auth state
  pb.authStore.clear();

  try {
    const timestamp2 = Date.now();
    const email = `test-autologin-${timestamp2}@example.com`;

    console.log(`Registering: ${email}`);
    const record = await pb.collection("users").create({
      email,
      password: TEST_USER_PASSWORD,
      passwordConfirm: TEST_USER_PASSWORD,
    });

    // Check if auth store is populated (auto-login)
    if (pb.authStore.isValid && pb.authStore.record) {
      console.log("✅ PASSED: Auto-login after registration");
      console.log(
        `   Auth store valid: ${pb.authStore.isValid ? "Yes ✓" : "No ✗"}`
      );
      console.log(
        `   Token: ${pb.authStore.token ? "Present ✓" : "Missing ✗"}`
      );
      console.log(
        `   User record: ${pb.authStore.record ? "Present ✓" : "Missing ✗"}`
      );
      console.log(`   User email: ${pb.authStore.record.email}\n`);

      const checks = [
        {
          name: "Auth store valid",
          pass: pb.authStore.isValid,
        },
        { name: "Token exists", pass: !!pb.authStore.token },
        { name: "Record exists", pass: pb.authStore.record !== null },
        {
          name: "Email matches",
          pass: pb.authStore.record?.email === email,
        },
      ];

      console.log("Verification checks:");
      for (const check of checks) {
        console.log(`   ${check.pass ? "✅" : "❌"} ${check.name}`);
      }

      const allPassed = checks.every((check) => check.pass);
      if (allPassed) {
        console.log("\n✅ All checks passed! Test 2 is successful.");
        return { success: true, userId: record.id };
      }
      console.log("\n❌ Some checks failed.");
      return { success: false };
    }
    console.log(
      "❌ FAILED: Registration succeeded but auto-login did not occur"
    );
    console.log(`   Auth store valid: ${pb.authStore.isValid}`);
    console.log(`   Token: ${pb.authStore.token ? "Present" : "Missing"}`);
    console.log(`   Record: ${pb.authStore.record ? "Present" : "Missing"}\n`);
    return { success: false };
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
    return { success: false };
  }
}

async function testDuplicateEmailRegistration() {
  console.log("\n🧪 Test 3: Duplicate Email Registration (Should Fail)\n");

  // Clear any existing auth state
  pb.authStore.clear();

  try {
    // First, create a user
    const timestamp3 = Date.now();
    const email = `test-duplicate-${timestamp3}@example.com`;

    console.log(`Creating first user: ${email}`);
    await pb.collection("users").create({
      email,
      password: TEST_USER_PASSWORD,
      passwordConfirm: TEST_USER_PASSWORD,
    });

    // Try to create another user with the same email
    console.log(`Attempting duplicate registration: ${email}`);
    await pb.collection("users").create({
      email,
      password: TEST_USER_PASSWORD,
      passwordConfirm: TEST_USER_PASSWORD,
    });

    // Should not reach here - duplicate should fail
    console.log(
      "❌ FAILED: Duplicate registration was allowed (should have failed)"
    );
    return { success: false };
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string; data?: unknown };
    if (error.status === 400) {
      console.log("✅ PASSED: Duplicate email correctly rejected");
      console.log(`   Status: ${error.status}`);
      console.log(`   Message: ${error.message || "Validation error"}\n`);
      return { success: true };
    }
    console.log(
      `❌ FAILED: Unexpected error: ${error.message || "Unknown error"}`
    );
    if (error.status) {
      console.log(`   Status: ${error.status}`);
    }
    console.log();
    return { success: false };
  }
}

async function testPasswordMismatch() {
  console.log("\n🧪 Test 4: Password Mismatch (Should Fail)\n");

  // Clear any existing auth state
  pb.authStore.clear();

  try {
    const timestamp4 = Date.now();
    const email = `test-mismatch-${timestamp4}@example.com`;

    console.log(`Attempting registration with mismatched passwords: ${email}`);
    await pb.collection("users").create({
      email,
      password: TEST_USER_PASSWORD,
      passwordConfirm: "different-password",
    });

    // Should not reach here - mismatch should fail
    console.log(
      "❌ FAILED: Password mismatch was allowed (should have failed)"
    );
    return { success: false };
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string; data?: unknown };
    if (error.status === 400) {
      console.log("✅ PASSED: Password mismatch correctly rejected");
      console.log(`   Status: ${error.status}`);
      console.log(`   Message: ${error.message || "Validation error"}\n`);
      return { success: true };
    }
    console.log(
      `❌ FAILED: Unexpected error: ${error.message || "Unknown error"}`
    );
    if (error.status) {
      console.log(`   Status: ${error.status}`);
    }
    console.log();
    return { success: false };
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

  const results = {
    test1: await testSuccessfulRegistration(),
    test2: await testAutoLoginAfterRegistration(),
    test3: await testDuplicateEmailRegistration(),
    test4: await testPasswordMismatch(),
  };

  const allPassed =
    results.test1.success &&
    results.test2.success &&
    results.test3.success &&
    results.test4.success;

  console.log(`\n${"=".repeat(50)}`);
  console.log("TEST SUMMARY");
  console.log("=".repeat(50));
  console.log(
    `Test 1 (Successful Registration): ${results.test1.success ? "✅ PASSED" : "❌ FAILED"}`
  );
  console.log(
    `Test 2 (Auto-Login): ${results.test2.success ? "✅ PASSED" : "❌ FAILED"}`
  );
  console.log(
    `Test 3 (Duplicate Email): ${results.test3.success ? "✅ PASSED" : "❌ FAILED"}`
  );
  console.log(
    `Test 4 (Password Mismatch): ${results.test4.success ? "✅ PASSED" : "❌ FAILED"}`
  );
  console.log("=".repeat(50));
  console.log(
    `Overall: ${allPassed ? "✅ ALL TESTS PASSED" : "❌ SOME TESTS FAILED"}`
  );

  process.exit(allPassed ? 0 : 1);
}

main().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
