// 檢查 package.json 與 package-lock.json 是否同步（零相依，Node >= 18）。
// 用法：node scripts/check-lockfile-sync.mjs
// 不同步時 exit 1 並列出差異；`npm ci` 在此狀態下必定失敗（EUSAGE）。
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));
const root = lock.packages?.[''] ?? {};
const problems = [];

for (const section of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
  const declared = pkg[section] ?? {};
  const locked = root[section] ?? {};
  for (const name of new Set([...Object.keys(declared), ...Object.keys(locked)])) {
    if (declared[name] !== locked[name]) {
      problems.push(`${section}.${name}: package.json=${declared[name] ?? '(absent)'} lockfile=${locked[name] ?? '(absent)'}`);
    }
  }
}
for (const name of Object.keys(pkg.dependencies ?? {})) {
  if (!lock.packages?.[`node_modules/${name}`]) {
    problems.push(`dependencies.${name}: missing node_modules entry in lockfile`);
  }
}

if (problems.length > 0) {
  console.error('package.json and package-lock.json are out of sync; `npm ci` will fail:');
  for (const p of problems) console.error(`  - ${p}`);
  console.error('Fix: run `npm install --package-lock-only --ignore-scripts` and commit the updated lockfile.');
  process.exit(1);
}
console.log('package.json and package-lock.json are in sync.');
