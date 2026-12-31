// Every check this repository has, in one place. CI, the validate-app skill and people all run this file.
//   npm run validate                 everything (needs Docker)
//   npm run validate -- app admin    only these parts
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1e8 });
const files = () => git('ls-files', '--cached', '--others', '--exclude-standard').split('\n')
  .filter((name) => name && existsSync(join(root, name)));

type Result = { check: string; ok: boolean; seconds: number };
const results: Result[] = [];

async function check(name: string, work: () => Promise<void> | void) {
  const started = Date.now();
  let ok = true;
  try {
    await work();
  } catch (error) {
    ok = false;
    console.error(`\n--- ${name} ---\n${error instanceof Error ? error.message : String(error)}`);
  }
  const seconds = Math.round((Date.now() - started) / 1000);
  results.push({ check: name, ok, seconds });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} (${seconds}s)`);
}

/** Runs a command quietly. Its output is shown only when it fails, or always in CI. */
function run(folder: string, command: string, env: Record<string, string> = {}): Promise<string> {
  return new Promise((done, fail) => {
    const child = spawn(command, { cwd: join(root, folder), shell: true, env: { ...process.env, ...env } });
    let output = '';
    const keep = (data: Buffer) => { output += data.toString(); if (process.env.CI) process.stdout.write(data); };
    child.stdout.on('data', keep);
    child.stderr.on('data', keep);
    child.on('error', fail);
    child.on('close', (code) => (code === 0 ? done(output) : fail(new Error(output || `Exit code ${code}`))));
  });
}

function secrets() {
  // The names of the patterns are joined here, so this file does not match itself.
  const pattern = new RegExp(['sb_' + 'secret_[A-Za-z0-9]{8,}', 'sbp_' + '[a-f0-9]{20,}'].join('|'));
  const found = files().filter((name) =>
    (/(^|\/)\.env($|\.)/.test(name) && !name.endsWith('.example')) || pattern.test(readFileSync(join(root, name), 'utf8')));
  if (found.length > 0) throw new Error(`A secret key or .env file. Remove it and replace the key:\n${found.join('\n')}`);
}

/** Links to files in this repository, in Markdown and in the showcase page. */
function links() {
  const broken: string[] = [];
  for (const name of files().filter((file) => file.endsWith('.md') || file === 'docs/index.html')) {
    const text = readFileSync(join(root, name), 'utf8').replace(/```[\s\S]*?```|`[^`\n]*`/g, '');
    const targets = [...text.matchAll(/\]\(([^)\s]+)\)|(?:src|href|srcset)="([^"]+)"/g)].map((m) => m[1] ?? m[2]);
    for (const target of targets) {
      const path = decodeURIComponent(target.split('#')[0]);
      if (!path || /^[a-z]+:/i.test(path) || path.includes('${')) continue;
      if (!existsSync(join(root, dirname(name), path))) broken.push(`${name}: ${target}`);
    }
  }
  if (broken.length > 0) throw new Error(`Broken links:\n${broken.join('\n')}`);
}

const services = 'studio,imgproxy,realtime,edge-runtime,logflare,vector,mailpit,postgres-meta,supavisor';

async function supabase(): Promise<Record<string, string>> {
  const read = async () => Object.fromEntries(
    [...(await run('.', 'npx supabase status -o env')).matchAll(/^([A-Z_]+)="?([^"\r\n]*)"?\r?$/gm)].map((m) => [m[1], m[2]]));
  try {
    return await read();
  } catch {
    await run('.', `npx supabase start -x ${services}`);
    return read();
  }
}

const parts: Record<string, () => Promise<void>> = {
  async repo() {
    await check('repo: no secret keys', secrets);
    await check('repo: links in documents', links);
  },
  async app() {
    await Promise.all([
      check('app: types', async () => { await run('mobile', 'npm run typecheck'); }),
      check('app: tests', async () => { await run('mobile', 'npm test'); }),
      check('app: expo-doctor', async () => { await run('mobile', 'npx expo-doctor'); }),
    ]);
  },
  async admin() {
    await check('admin: lint', async () => { await run('admin', 'npm run lint'); });
    await check('admin: tests', async () => { await run('admin', 'npm test'); });
    await check('admin: types and build', async () => { await run('admin', 'npm run build'); });
  },
  // One after another: they share a database.
  async database() {
    await check('database: types', async () => { await run('.', 'npm run typecheck'); });
    let local: Record<string, string> = {};
    await check('database: local Supabase', async () => { local = await supabase(); });
    if (!local.API_URL) return;
    if (!local.API_URL.startsWith('http://127.0.0.1:')) throw new Error('These checks may only use 127.0.0.1');
    await check('database: tests', async () => { await run('.', 'npm run test:db'); });
    await check('database: public API', async () => {
      await run('.', 'node scripts/check-api.ts', { API_URL: local.API_URL, API_KEY: local.PUBLISHABLE_KEY });
    });
    await check('admin: browser tests', async () => {
      await run('admin', 'npm run test:e2e', {
        VITE_API_URL: local.API_URL, VITE_API_KEY: local.PUBLISHABLE_KEY, LOCAL_SECRET_KEY: local.SECRET_KEY,
      });
    });
  },
};

const asked = process.argv.slice(2);
const unknown = asked.filter((name) => !(name in parts));
if (unknown.length > 0) {
  console.error(`Unknown part: ${unknown.join(', ')}. Use: ${Object.keys(parts).join(', ')}`);
  process.exit(2);
}
// In order, so that timing limits in the tests are not upset by other work.
for (const name of asked.length > 0 ? asked : Object.keys(parts)) await parts[name]();

const failed = results.filter((result) => !result.ok);
console.log(failed.length > 0
  ? `\n${failed.length} of ${results.length} checks failed: ${failed.map((result) => result.check).join('; ')}`
  : `\nAll ${results.length} checks passed`);
if (asked.length > 0) console.log(`Only these parts were run: ${asked.join(', ')}`);
process.exit(failed.length > 0 ? 1 : 0);
