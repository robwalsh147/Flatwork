/*! Flatwork (c) 2026 RW. All rights reserved. Proprietary; see LICENSE.txt. */
// Packs the Flatwork source into one AES-256-GCM encrypted file for GitHub: github/flatwork-source.enc
// Usage (from the App folder):  npm run encrypt-source
// Key: C:\Users\<you>\.flatwork-keys\flatwork-source.key (created on first run). Never commit the key.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync, mkdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { homedir } from 'node:os';
import { randomBytes, createCipheriv, createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const OUT = join(ROOT, 'github', 'flatwork-source.enc');
const KEY_DIR = join(homedir(), '.flatwork-keys');
const KEY_FILE = process.env.FLATWORK_KEY_FILE || join(KEY_DIR, 'flatwork-source.key');
const SKIP = new Set(['node_modules', 'dist', 'github', 'crash-logs', 'test-photos', 'target', '.git', '.vite', 'src-tauri/gen']); // folder names, or paths from the project root
const SKIP_FILE = (n) => /\.(exe|msi|log|pfx|key)$/i.test(n);

function key() {
  if (!existsSync(KEY_FILE)) {
    mkdirSync(KEY_DIR, { recursive: true });
    writeFileSync(KEY_FILE, randomBytes(32).toString('base64') + '\n', { mode: 0o600 });
    console.log(`New key created: ${KEY_FILE}\nBACK IT UP. Without it the encrypted source cannot be opened.`);
  }
  const k = Buffer.from(readFileSync(KEY_FILE, 'utf8').trim(), 'base64');
  if (k.length !== 32) throw new Error('Key file is not a 32-byte base64 key');
  return k;
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) { if (!SKIP.has(name) && !SKIP.has(relative(ROOT, p).split(sep).join('/'))) walk(p, out); }
    else if (!SKIP_FILE(name)) out.push(p);
  }
  return out;
}

const files = walk(ROOT).map((p) => ({ path: relative(ROOT, p).split(sep).join('/'), data: readFileSync(p).toString('base64') }));
const payload = gzipSync(Buffer.from(JSON.stringify({ format: 'flatwork-source/1', created: new Date().toISOString(), files })), { level: 9 });
const iv = randomBytes(12);
const cipher = createCipheriv('aes-256-gcm', key(), iv);
cipher.setAAD(Buffer.from('flatwork-source/1'));
const enc = Buffer.concat([cipher.update(payload), cipher.final()]);
const tag = cipher.getAuthTag();
// layout: magic(8) | iv(12) | tag(16) | ciphertext
writeFileSync(OUT, Buffer.concat([Buffer.from('FLATENC1'), iv, tag, enc]));
console.log(`Encrypted ${files.length} files -> ${relative(ROOT, OUT)} (${(enc.length / 1024).toFixed(0)} KB, sha256 ${createHash('sha256').update(enc).digest('hex').slice(0, 16)}…)`);
