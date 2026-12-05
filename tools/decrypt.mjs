/*! Flatwork (c) 2026 RW. All rights reserved. Proprietary; see LICENSE.txt. */
// Restores the Flatwork source from github/flatwork-source.enc into a folder.
// Usage:  node github/tools/decrypt.mjs [output-folder]    (default: ./flatwork-source-restored)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { homedir } from 'node:os';
import { createDecipheriv } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ENC = fileURLToPath(new URL('../flatwork-source.enc', import.meta.url));
const KEY_FILE = process.env.FLATWORK_KEY_FILE || join(homedir(), '.flatwork-keys', 'flatwork-source.key');
const outDir = resolve(process.argv[2] || 'flatwork-source-restored');

if (!existsSync(KEY_FILE)) { console.error(`Key not found: ${KEY_FILE}\nRestore it from your backup (or set FLATWORK_KEY_FILE).`); process.exit(1); }
const key = Buffer.from(readFileSync(KEY_FILE, 'utf8').trim(), 'base64');
const buf = readFileSync(ENC);
if (buf.subarray(0, 8).toString() !== 'FLATENC1') { console.error('Not a Flatwork encrypted file'); process.exit(1); }
const iv = buf.subarray(8, 20), tag = buf.subarray(20, 36), data = buf.subarray(36);
const d = createDecipheriv('aes-256-gcm', key, iv);
d.setAAD(Buffer.from('flatwork-source/1'));
d.setAuthTag(tag);
let plain;
try { plain = Buffer.concat([d.update(data), d.final()]); } catch { console.error('Wrong key or the file was tampered with.'); process.exit(1); }
const { files, created } = JSON.parse(gunzipSync(plain).toString('utf8'));
for (const f of files) {
  const p = join(outDir, ...f.path.split('/'));
  if (!p.startsWith(outDir)) continue; // never write outside the target folder
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, Buffer.from(f.data, 'base64'));
}
console.log(`Restored ${files.length} files (snapshot ${created}) to ${outDir}\nThen run: npm install`);
