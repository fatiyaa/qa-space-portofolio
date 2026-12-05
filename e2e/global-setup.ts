import { execSync } from "node:child_process";
import fs from "node:fs";
import {
  API_ROOT,
  API_URL,
  FIXTURES_FILE,
  RUN_DIR,
  SEED_SCRIPT,
  STORAGE_STATE,
  WEB_URL,
} from "./lib/env";

export default async function globalSetup(): Promise<void> {
  fs.mkdirSync(RUN_DIR, { recursive: true });

  const prefix = `E2E-${Date.now()}`;
  const output = execSync(
    `bundle exec rails runner "${SEED_SCRIPT}"`,
    {
      cwd: API_ROOT,
      env: { ...process.env, E2E_PREFIX: prefix },
      encoding: "utf8",
      timeout: 180_000,
    },
  );

  const marker = "E2E_FIXTURES:";
  const line = output
    .split(/\r?\n/)
    .find((candidate) => candidate.startsWith(marker));
  if (!line) {
    throw new Error(`Fixture seed produced no ${marker} line.\n${output}`);
  }

  const seed = JSON.parse(line.slice(marker.length));

  const login = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "admin@example.com",
      password: "admin123",
    }),
  });
  if (!login.ok) {
    throw new Error(`Login failed: HTTP ${login.status}`);
  }
  const { token } = (await login.json()) as { token: string };

  fs.writeFileSync(
    FIXTURES_FILE,
    JSON.stringify({ ...seed, token, webUrl: WEB_URL, apiUrl: API_URL }, null, 2),
  );

  fs.writeFileSync(
    STORAGE_STATE,
    JSON.stringify({
      cookies: [],
      origins: [
        {
          origin: WEB_URL,
          localStorage: [{ name: "auth_token", value: token }],
        },
      ],
    }),
  );
}
