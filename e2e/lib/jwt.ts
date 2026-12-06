import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { API_ROOT } from "./env";

function base64url(value: string | Buffer): string {
  return Buffer.from(value)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function readSecret(): string {
  if (process.env.SECRET_KEY_BASE) return process.env.SECRET_KEY_BASE;

  const configPath = path.join(API_ROOT, "config", "application.yml");
  if (fs.existsSync(configPath)) {
    const match = fs
      .readFileSync(configPath, "utf8")
      .match(/^\s*SECRET_KEY_BASE:\s*["']?([^"'\r\n]+)["']?/m);
    if (match) return match[1].trim();
  }

  throw new Error(
    "SECRET_KEY_BASE is required to mint tenant/role test tokens. Set it in the environment.",
  );
}

export interface TestClaims {
  user_id: number;
  role: string;
  scheme?: string | null;
  exp?: number;
}

export function mintToken(
  claims: TestClaims,
  secret = readSecret(),
): string {
  const header = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64url(
    JSON.stringify({
      ...claims,
      exp: claims.exp ?? Math.floor(Date.now() / 1000) + 60 * 60,
    }),
  );
  const body = `${header}.${payload}`;
  const signature = crypto
    .createHmac("sha256", secret)
    .update(body)
    .digest("base64url");
  return `${body}.${signature}`;
}

export function decodePayload(token: string): Record<string, unknown> {
  const [, payload] = token.split(".");
  return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
}
