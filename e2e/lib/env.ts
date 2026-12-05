import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

export const E2E_ROOT = path.resolve(here, "..");
export const REPO_ROOT = path.resolve(E2E_ROOT, "..");
export const API_ROOT = path.join(REPO_ROOT, "api");

export const WEB_URL = process.env.E2E_WEB_URL ?? "http://localhost:5173";
export const API_URL =
  process.env.E2E_API_URL ?? "http://localhost:3001/api/v1";
export const API_ORIGIN = new URL(API_URL).origin;

export const RUN_DIR = path.join(E2E_ROOT, ".run");
export const FIXTURES_FILE = path.join(RUN_DIR, "fixtures.json");
export const STORAGE_STATE = path.join(RUN_DIR, "storage.json");
export const SEED_SCRIPT = path.join(E2E_ROOT, "fixtures", "seed.rb");
export const TOKEN_LIFETIME_SCRIPT = path.join(
  E2E_ROOT,
  "fixtures",
  "token_lifetime.rb",
);
