import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VERSION_REGEX = /^v/;
const PB_DIR = path.join(__dirname, "..");
const BIN_DIR = path.join(PB_DIR, "bin");
const VERSION_FILE = path.join(PB_DIR, ".pb-version");
const BINARY_NAME =
  process.platform === "win32" ? "pocketbase.exe" : "pocketbase";
const BINARY_PATH = path.join(BIN_DIR, BINARY_NAME);

async function getLatestVersion(): Promise<string> {
  const response = await fetch(
    "https://api.github.com/repos/pocketbase/pocketbase/releases/latest"
  );
  const data = (await response.json()) as { tag_name: string };
  return data.tag_name.replace(VERSION_REGEX, "");
}

async function downloadPocketBase(version: string): Promise<void> {
  const platform = process.platform;
  const arch = process.arch;

  let osArch: string;
  if (platform === "darwin") {
    osArch = arch === "arm64" ? "darwin_arm64" : "darwin_amd64";
  } else if (platform === "linux") {
    osArch = arch === "arm64" ? "linux_arm64" : "linux_amd64";
  } else if (platform === "win32") {
    osArch = arch === "arm64" ? "windows_arm64" : "windows_amd64";
  } else {
    throw new Error(`Unsupported platform: ${platform}`);
  }

  const filename = `pocketbase_${version}_${osArch}.zip`;
  const url = `https://github.com/pocketbase/pocketbase/releases/download/v${version}/${filename}`;

  console.log(`Downloading PocketBase v${version}...`);
  const downloadPath = path.join(PB_DIR, filename);

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `Failed to download: ${response.status} ${response.statusText}`
    );
  }

  const buffer = await response.arrayBuffer();
  fs.writeFileSync(downloadPath, new Uint8Array(buffer));

  console.log("Extracting...");
  if (!fs.existsSync(BIN_DIR)) {
    fs.mkdirSync(BIN_DIR, { recursive: true });
  }

  const unzipCmd =
    platform === "win32"
      ? `tar -xf "${downloadPath}" -C "${BIN_DIR}"`
      : `unzip -o "${downloadPath}" -d "${BIN_DIR}"`;

  execSync(unzipCmd, { stdio: "inherit" });

  fs.unlinkSync(downloadPath);

  if (platform !== "win32") {
    execSync(`chmod +x "${BINARY_PATH}"`);
  }

  console.log(`✓ PocketBase v${version} ready at ${BINARY_PATH}`);
}

async function main() {
  if (!fs.existsSync(PB_DIR)) {
    fs.mkdirSync(PB_DIR, { recursive: true });
  }

  if (fs.existsSync(BINARY_PATH)) {
    console.log("PocketBase binary already exists, skipping download");
    return;
  }

  let version: string;
  if (fs.existsSync(VERSION_FILE)) {
    version = fs.readFileSync(VERSION_FILE, "utf-8").trim();
    console.log(`Using pinned version: v${version}`);
  } else {
    version = await getLatestVersion();
    console.log(`Latest version: v${version}`);
    fs.writeFileSync(VERSION_FILE, version);
  }

  await downloadPocketBase(version);
}

main().catch((err) => {
  console.error("Error:", err.message);
  process.exit(1);
});
