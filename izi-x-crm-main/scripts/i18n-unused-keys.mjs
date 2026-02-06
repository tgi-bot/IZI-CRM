import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import process from 'node:process';
 
const LOCALES = /** @type {const} */ (['en', 'ru', 'ar']);
 
const ROOT = resolve(process.cwd());
const SRC_DIR = resolve(ROOT, 'src');
const GENERATED_MESSAGES_TS = resolve(SRC_DIR, 'generated', 'messages.ts');
 
const args = new Set(process.argv.slice(2));
const FIX = args.has('--fix');
const JSON_OUT = args.has('--json');
const VERBOSE = args.has('--verbose');
const dumpArg = process.argv.find((a) => a === '--dump-tsc' || a.startsWith('--dump-tsc='));
const DUMP_TSC_PATH = dumpArg
  ? resolve(
      ROOT,
      dumpArg.includes('=') ? dumpArg.slice(dumpArg.indexOf('=') + 1) : '.tmp/i18n-unused-keys.tsc.log'
    )
  : null;
 
function isPlainObject(v) {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
 
function flattenTranslations(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj ?? {})) {
    const nextKey = prefix ? `${prefix}.${k}` : k;
    if (isPlainObject(v)) flattenTranslations(v, nextKey, out);
    else out[nextKey] = String(v);
  }
  return out;
}
 
function findI18nFiles(dir, list = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) findI18nFiles(p, list);
    else if (name.includes('i18n.json')) list.push(p);
  }
  return list;
}
 
function loadI18nKeysAndSources() {
  const files = findI18nFiles(SRC_DIR);
  const allKeys = new Set();
  const keyToFile = new Map();
 
  for (const filePath of files) {
    const raw = readFileSync(filePath, 'utf8');
    /** @type {Record<string, any>} */
    const json = JSON.parse(raw);
 
    // Prefer ru because `FormatjsIntl.Message.ids` is based on messages.ru
    const baseLocale =
      (json.ru && isPlainObject(json.ru) && 'ru') ||
      (json.en && isPlainObject(json.en) && 'en') ||
      (json.ar && isPlainObject(json.ar) && 'ar') ||
      'ru';
 
    const flatBase = flattenTranslations(json[baseLocale] ?? {});
    for (const key of Object.keys(flatBase)) {
      const prev = keyToFile.get(key);
      if (prev && prev !== filePath) {
        throw new Error(`Duplicate i18n key "${key}" in:\n- ${prev}\n- ${filePath}`);
      }
      keyToFile.set(key, filePath);
      allKeys.add(key);
    }
  }
 
  return { allKeys, keyToFile };
}
 
function buildEmptyMessagesTs() {
  const DUMMY_KEY = '__i18n_dummy__';
  return `// TEMP file written by scripts/i18n-unused-keys.mjs (will be restored). DO NOT COMMIT.
export const messages = {
  en: { "${DUMMY_KEY}": "" },
  ru: { "${DUMMY_KEY}": "" },
  ar: { "${DUMMY_KEY}": "" }
} as const;
export type MessageKey = "${DUMMY_KEY}";
`;
}
 
function run(cmd, cmdArgs) {
  const r = spawnSync(cmd, cmdArgs, {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: 'pipe',
    shell: process.platform === 'win32',
  });
  return {
    code: r.status ?? 1,
    out: `${r.stdout ?? ''}\n${r.stderr ?? ''}`.trim(),
  };
}
 
function collectUsedKeysFromTypecheckOutput(output, allKeys) {
  const used = new Set();
 
  for (const line of output.split(/\r?\n/g)) {
    for (const m of line.matchAll(/'([^']+)'/g)) {
      const s = m[1];
      if (allKeys.has(s)) used.add(s);
    }
    for (const m of line.matchAll(/"([^"]+)"/g)) {
      const s = m[1];
      if (allKeys.has(s)) used.add(s);
    }
  }
 
  return used;
}
 
function deleteDotPath(obj, dotKey) {
  const parts = dotKey.split('.');
  let cur = obj;
 
  for (let i = 0; i < parts.length - 1; i++) {
    const p = parts[i];
    if (!isPlainObject(cur[p])) return; // nothing to delete
    cur = cur[p];
  }
 
  delete cur[parts[parts.length - 1]];
 
  // prune empty objects upwards
  function prune(node, idx) {
    if (!isPlainObject(node)) return;
    if (idx >= parts.length) return;
 
    const key = parts[idx];
    const child = node[key];
    if (isPlainObject(child)) {
      prune(child, idx + 1);
      if (Object.keys(child).length === 0) delete node[key];
    }
  }
 
  prune(obj, 0);
}
 
function writeJsonPretty(filePath, obj) {
  writeFileSync(filePath, JSON.stringify(obj, null, 2) + '\n', 'utf8');
}
 
let originalMessagesTs = null;
const restore = () => {
  if (originalMessagesTs != null) {
    writeFileSync(GENERATED_MESSAGES_TS, originalMessagesTs, 'utf8');
    originalMessagesTs = null;
  }
};
 
process.on('SIGINT', () => {
  restore();
  process.exit(130);
});
process.on('SIGTERM', () => {
  restore();
  process.exit(143);
});
process.on('uncaughtException', (e) => {
  restore();
  throw e;
});
process.on('unhandledRejection', (e) => {
  restore();
  throw e;
});
 
const { allKeys, keyToFile } = loadI18nKeysAndSources();
 
// 1) temporarily make MessageKey/ids = never
originalMessagesTs = readFileSync(GENERATED_MESSAGES_TS, 'utf8');
writeFileSync(GENERATED_MESSAGES_TS, buildEmptyMessagesTs(), 'utf8');
 
// 2) type-check -> parse used keys -> restore
let typecheckOut = '';
let typecheckCode = 0;
try {
  const r = run('npm', ['run', 'type-check', '--silent']);
  typecheckOut = r.out;
  typecheckCode = r.code;
} finally {
  restore();
}
 
if (DUMP_TSC_PATH) {
  mkdirSync(resolve(DUMP_TSC_PATH, '..'), { recursive: true });
  writeFileSync(DUMP_TSC_PATH, typecheckOut + '\n', 'utf8');
}

if (VERBOSE) {
  console.log(typecheckOut);
}
 
// NOTE: we expect type-check to fail here; that's the whole point.
const usedKeys = collectUsedKeysFromTypecheckOutput(typecheckOut, allKeys);
const unusedKeys = Array.from(allKeys).filter((k) => !usedKeys.has(k)).sort();
 
if (JSON_OUT) {
  console.log(JSON.stringify({ all: allKeys.size, used: usedKeys.size, unused: unusedKeys }, null, 2));
} else {
  console.log(`All keys: ${allKeys.size}`);
  console.log(`Used keys (from type-check errors): ${usedKeys.size}`);
  console.log(`Unused keys: ${unusedKeys.length}`);
  if (unusedKeys.length) {
    console.log('\nUnused keys:');
    for (const k of unusedKeys) console.log(`- ${k}`);
  }
}
 
if (unusedKeys.length === 0) {
  process.exit(0);
}
 
if (!FIX) {
  // CI-friendly: fail when unused keys exist
  process.exit(1);
}
 
// 3) --fix: delete unused keys from their source i18n files
const fileToKeys = new Map();
for (const k of unusedKeys) {
  const file = keyToFile.get(k);
  if (!file) continue;
  const list = fileToKeys.get(file) ?? [];
  list.push(k);
  fileToKeys.set(file, list);
}
 
for (const [file, keys] of fileToKeys.entries()) {
  const raw = readFileSync(file, 'utf8');
  /** @type {Record<string, any>} */
  const json = JSON.parse(raw);
 
  for (const locale of LOCALES) {
    if (!json[locale] || !isPlainObject(json[locale])) continue;
    for (const k of keys) deleteDotPath(json[locale], k);
  }
 
  writeJsonPretty(file, json);
}
 
// 4) final safety check
const finalCheck = run('npm', ['run', 'type-check', '--silent']);
if (finalCheck.code !== 0) {
  console.error(finalCheck.out);
  process.exit(finalCheck.code);
}
 
process.exit(0);

