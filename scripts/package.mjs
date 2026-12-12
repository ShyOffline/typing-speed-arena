import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildStandalone } from './build-standalone.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

buildStandalone({ check: false });

const pkgPath = path.join(repoRoot, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const version = pkg.version;

if (!version) {
  throw new Error('Missing version in package.json');
}

const distDir = path.join(repoRoot, 'dist');
fs.mkdirSync(distDir, { recursive: true });

const zipName = `typing-speed-arena-v${version}.zip`;
const zipRelPath = path.join('dist', zipName);
const zipAbsPath = path.join(distDir, zipName);

if (fs.existsSync(zipAbsPath)) {
  fs.unlinkSync(zipAbsPath);
}

execFileSync(
  'zip',
  [
    '-r',
    '-q',
    zipRelPath,
    'index.html',
    'styles.css',
    'README.md',
    'assets',
    'src',
    '-x',
    '*.DS_Store',
  ],
  { cwd: repoRoot, stdio: 'inherit' }
);

const stats = fs.statSync(zipAbsPath);
console.log(`Packaged ${zipAbsPath} (${stats.size} bytes)`);
