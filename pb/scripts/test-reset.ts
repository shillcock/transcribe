import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TEST_DATA_DIR = path.join(__dirname, "..", "pb_data_test");

function resetTestDatabase() {
  if (fs.existsSync(TEST_DATA_DIR)) {
    console.log("Removing test database...");
    fs.rmSync(TEST_DATA_DIR, { recursive: true, force: true });
  }

  console.log("Creating fresh test database directory...");
  fs.mkdirSync(TEST_DATA_DIR, { recursive: true });

  console.log("✓ Test database reset complete");
}

resetTestDatabase();
