import { cpSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const websiteDir = path.join(rootDir, 'website');
const distDir = path.join(rootDir, 'dist');

const PUBLIC_FILES = ['index.html', 'styles.css', 'theme-init.js', 'app.js', 'data.js', 'office-bg.jpg'];

execFileSync(process.execPath, [path.join(websiteDir, 'build.mjs')], {
  cwd: rootDir,
  stdio: 'inherit',
});

rmSync(distDir, { recursive: true, force: true });
mkdirSync(distDir, { recursive: true });

let totalBytes = 0;
for (const file of PUBLIC_FILES) {
  const src = path.join(websiteDir, file);
  const dest = path.join(distDir, file);
  cpSync(src, dest);
  totalBytes += statSync(dest).size;
}

console.log(`Built dist/ (${PUBLIC_FILES.length} public files, ${(totalBytes / 1024).toFixed(1)} kB)`);
