import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const websiteDir = path.join(rootDir, 'website');
const distDir = path.join(rootDir, 'dist');

const PUBLIC_FILES = ['index.html', 'styles.css', 'theme-init.js', 'app.js', 'data.js', 'office-bg.jpg'];

function shortHash(filePath) {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex').slice(0, 8);
}

function replaceExact(content, target, replacement, label) {
  if (!content.includes(target)) {
    throw new Error(`Expected reference ${target} not found in ${label}`);
  }
  return content.replaceAll(target, replacement);
}

execFileSync(process.execPath, [path.join(websiteDir, 'build.mjs')], {
  cwd: rootDir,
  stdio: 'inherit',
});

rmSync(distDir, { recursive: true, force: true });
mkdirSync(distDir, { recursive: true });

for (const file of PUBLIC_FILES) {
  cpSync(path.join(websiteDir, file), path.join(distDir, file));
}

// Hash leaf assets first, rewrite dist/app.js before hashing it, then rewrite dist/index.html.
const hashes = {
  'office-bg.jpg': shortHash(path.join(distDir, 'office-bg.jpg')),
  'styles.css': shortHash(path.join(distDir, 'styles.css')),
  'theme-init.js': shortHash(path.join(distDir, 'theme-init.js')),
  'data.js': shortHash(path.join(distDir, 'data.js')),
};

const distAppPath = path.join(distDir, 'app.js');
const appSrc = readFileSync(distAppPath, 'utf8');
const appOut = replaceExact(
  appSrc,
  'src="office-bg.jpg"',
  `src="office-bg.jpg?v=${hashes['office-bg.jpg']}"`,
  'dist/app.js',
);
writeFileSync(distAppPath, appOut, 'utf8');
hashes['app.js'] = shortHash(distAppPath);

const distIndexPath = path.join(distDir, 'index.html');
let indexHtml = readFileSync(distIndexPath, 'utf8');
indexHtml = replaceExact(indexHtml, 'href="styles.css"', `href="styles.css?v=${hashes['styles.css']}"`, 'dist/index.html');
indexHtml = replaceExact(indexHtml, 'src="theme-init.js"', `src="theme-init.js?v=${hashes['theme-init.js']}"`, 'dist/index.html');
indexHtml = replaceExact(indexHtml, 'src="data.js"', `src="data.js?v=${hashes['data.js']}"`, 'dist/index.html');
indexHtml = replaceExact(indexHtml, 'src="app.js"', `src="app.js?v=${hashes['app.js']}"`, 'dist/index.html');
writeFileSync(distIndexPath, indexHtml, 'utf8');

let totalBytes = 0;
for (const file of PUBLIC_FILES) {
  totalBytes += statSync(path.join(distDir, file)).size;
}

const hashSummary = Object.entries(hashes).map(([f, h]) => `${f}=${h}`).join(', ');
console.log(`Built dist/ (${PUBLIC_FILES.length} public files, ${(totalBytes / 1024).toFixed(1)} kB) [${hashSummary}]`);
