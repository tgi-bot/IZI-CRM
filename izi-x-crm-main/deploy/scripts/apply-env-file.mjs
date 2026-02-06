import fs from "node:fs";
import path from "node:path";

/**
 * Heroku buildpack hook.
 *
 * Heroku exposes config vars as env vars during build, so we can select which
 * env file to use for Vite by copying it to `.env` before `vite build`.
 *
 * Usage:
 * - Set CRM_ENV_FILE to a path inside the repo, e.g. `deploy/env/.env.staging`
 */
const envFile = process.env.CRM_ENV_FILE;

if (!envFile || !String(envFile).trim()) {
  // Not configured => keep Vite default behavior (no forced `.env` copy)
  console.log("[env] CRM_ENV_FILE is not set; skipping env file copy");
  process.exit(0);
}

const src = path.resolve(String(envFile).trim());
const dst = path.resolve(".env");

if (!fs.existsSync(src)) {
  throw new Error(`[env] CRM_ENV_FILE points to missing file: ${src}`);
}

fs.copyFileSync(src, dst);
console.log(`[env] Using ${src} -> ${dst}`);


