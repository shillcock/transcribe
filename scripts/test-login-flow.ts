import PocketBase from "pocketbase";

const PB_URL = process.env.VITE_PB_URL || "http://127.0.0.1:8090";
const pb = new PocketBase(PB_URL);

const TEST_USER_EMAIL = "test@example.com";
const TEST_USER_PASSWORD = "testpassword123";

async function testInvalidLogin() {
  console.log("Test 1: Failed login with invalid credentials");
  try {
    await pb
      .collection("users")
      .authWithPassword(TEST_USER_EMAIL, "wrongpassword");
    console.log("❌ FAILED: Should have thrown an error");
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string };
    if (error.status === 400) {
      console.log("✅ PASSED: Invalid credentials rejected");
      console.log(
        `   Error message: ${error.message || "Failed to authenticate"}\n`
      );
    } else {
      console.log(`❌ FAILED: Unexpected error: ${error.message}\n`);
    }
  }
}

async function ensureTestUserExists() {
  try {
    await pb
      .collection("users")
      .getFirstListItem(`email = "${TEST_USER_EMAIL}"`);
    console.log("   User exists, proceeding with login...");
  } catch {
    console.log("   User doesn't exist, creating test user...");
    await pb.collection("users").create({
      email: TEST_USER_EMAIL,
      password: TEST_USER_PASSWORD,
      passwordConfirm: TEST_USER_PASSWORD,
    });
    console.log("   Test user created");
  }
}

async function testSuccessfulLogin() {
  console.log("Test 2: Successful login with valid credentials");
  try {
    await ensureTestUserExists();
    pb.authStore.clear();

    const authData = await pb
      .collection("users")
      .authWithPassword(TEST_USER_EMAIL, TEST_USER_PASSWORD);

    if (pb.authStore.isValid && pb.authStore.record) {
      console.log("✅ PASSED: Login successful");
      console.log(`   User: ${authData.record.email}`);
      console.log(`   Token: ${pb.authStore.token ? "Present" : "Missing"}\n`);
    } else {
      console.log("❌ FAILED: Login succeeded but auth store invalid\n");
    }
  } catch (err: unknown) {
    const error = err as { message?: string };
    console.log(`❌ FAILED: ${error.message}\n`);
  }
}

function testAuthState() {
  console.log("Test 3: Verify auth state after login");
  if (pb.authStore.isValid) {
    console.log("✅ PASSED: Auth store is valid");
    console.log(`   User ID: ${pb.authStore.record?.id}`);
    console.log(`   User Email: ${pb.authStore.record?.email}`);
  } else {
    console.log("❌ FAILED: Auth store is invalid");
  }
}

function testLogout() {
  console.log("\nTest 4: Logout clears auth state");
  pb.authStore.clear();
  if (pb.authStore.isValid || pb.authStore.token) {
    console.log("❌ FAILED: Logout did not clear auth state");
  } else {
    console.log("✅ PASSED: Logout cleared auth state");
  }
}

async function testLoginFlow() {
  console.log("🧪 Testing Phase 12: Login Flow\n");

  await testInvalidLogin();
  await testSuccessfulLogin();
  testAuthState();
  testLogout();

  console.log("\n✅ Login flow tests complete!");
}

testLoginFlow().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
