import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

function parseSemver(v) {
  const m = String(v).match(/^(\d+)\.(\d+)\.(\d+)/);
  if (!m) return [0, 0, 0];
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function isAtLeast(version, min) {
  const a = parseSemver(version);
  const b = parseSemver(min);
  for (let i = 0; i < 3; i++) {
    if (a[i] > b[i]) return true;
    if (a[i] < b[i]) return false;
  }
  return true;
}

const MIN_VERSION = '9.2.0';
const packages = ['@capacitor/core', '@capacitor/android'];
let ok = true;

for (const pkg of packages) {
  const pkgPath = resolve(process.cwd(), 'node_modules', pkg, 'package.json');
  const data = JSON.parse(readFileSync(pkgPath, 'utf8'));
  const ver = data.version;
  if (!isAtLeast(ver, MIN_VERSION)) {
    console.error(`[SECURITY FAIL] ${pkg}@${ver} < ${MIN_VERSION} (GHSA-7h4g-wwcm-g79w)`);
    ok = false;
  } else {
    console.log(`[SECURITY OK] ${pkg}@${ver} >= ${MIN_VERSION}`);
  }
}

if (!ok) {
  process.exit(1);
}
