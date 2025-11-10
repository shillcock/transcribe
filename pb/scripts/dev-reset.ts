import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEV_DATA_DIR = path.join(__dirname, "..", "pb_data");

function resetDevDatabase() {
  if (fs.existsSync(DEV_DATA_DIR)) {
    console.log("Removing development database...");
    fs.rmSync(DEV_DATA_DIR, { recursive: true, force: true });
  }

  console.log("Creating fresh development database directory...");
  fs.mkdirSync(DEV_DATA_DIR, { recursive: true });

  console.log("✓ Development database reset complete");
}

resetDevDatabase();
