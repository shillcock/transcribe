import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PB_DIR = path.join(__dirname, "..");
const BINARY_NAME =
  process.platform === "win32" ? "pocketbase.exe" : "pocketbase";
const BINARY_PATH = path.join(PB_DIR, "bin", BINARY_NAME);

function createAdminUser(): void {
  if (!fs.existsSync(BINARY_PATH)) {
    throw new Error(
      "PocketBase binary not found. Run 'bun run pb:download' first."
    );
  }

  const adminEmail = process.env.PB_ADMIN_EMAIL || "admin@test.com";
  const adminPassword = process.env.PB_ADMIN_PASSWORD || "0000000000";
  const devDataDir = path.join(PB_DIR, "pb_data");

  console.log("Creating admin user...");
  try {
    execSync(
      `"${BINARY_PATH}" superuser upsert --dir="${devDataDir}" "${adminEmail}" "${adminPassword}"`,
      { stdio: "inherit" }
    );
    console.log(`✓ Admin user created: ${adminEmail}`);
  } catch {
    console.warn("Could not create admin user (may already exist)");
  }
}

function main() {
  createAdminUser();
}

main();
