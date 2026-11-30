import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = resolve(root, 'dist');

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

for (const entry of ['index.html', 'src', 'vendor']) {
  cpSync(resolve(root, entry), resolve(dist, entry), { recursive: true });
}

console.log('Staged static site into dist/ (index.html, src/, vendor/)');
