import PocketBase from "pocketbase";

const PB_URL = process.env.VITE_PB_URL || "http://127.0.0.1:8090";
const ADMIN_EMAIL = process.env.PB_ADMIN_EMAIL || "admin@example.com";
const ADMIN_PASSWORD = process.env.PB_ADMIN_PASSWORD || "admin1234";

const pb = new PocketBase(PB_URL);

const TEST_USER_EMAIL = "test@example.com";
const TEST_USER_PASSWORD = "password1234";

async function seedTestUser() {
  try {
    // Try to authenticate as admin (assumes admin exists)
    await pb.admins.authWithPassword(ADMIN_EMAIL, ADMIN_PASSWORD);
  } catch {
    console.log("Note: Admin auth failed, trying to create user anyway");
  }

  try {
    // Check if user already exists
    const existing = await pb
      .collection("users")
      .getFirstListItem(`email = "${TEST_USER_EMAIL}"`);
    console.log(`✓ Test user already exists: ${existing.email}`);

    // Ensure user is verified
    if (!existing.verified) {
      await pb.collection("users").update(existing.id, { verified: true });
      console.log("✓ Test user verified");
    }
    return;
  } catch {
    // User doesn't exist, create it
  }

  try {
    const testUser = await pb.collection("users").create({
      email: TEST_USER_EMAIL,
      password: TEST_USER_PASSWORD,
      passwordConfirm: TEST_USER_PASSWORD,
      verified: true,
    });

    console.log(`✓ Test user created: ${testUser.email}`);
  } catch (err) {
    const error = err as { message?: string };
    console.error(`✗ Failed to create test user: ${error.message}`);
    throw err;
  }
}

seedTestUser().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
