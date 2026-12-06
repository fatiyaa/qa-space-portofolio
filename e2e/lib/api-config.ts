import fs from "node:fs";
import path from "node:path";
import { API_ROOT } from "./env";

export function readApiSetting(key: string): string | undefined {
  if (process.env[key]) return process.env[key];

  const configPath = path.join(API_ROOT, "config", "application.yml");
  if (!fs.existsSync(configPath)) return undefined;

  const match = fs
    .readFileSync(configPath, "utf8")
    .match(new RegExp(`^\\s*${key}:\\s*["']?([^"'\\r\\n#]+)["']?`, "m"));
  return match?.[1].trim();
}
