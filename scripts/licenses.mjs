import { readFileSync, writeFileSync } from 'node:fs';

const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
const allowed = new Set(['MIT', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC']);
const packages = new Map();
for (const [location, metadata] of Object.entries(lock.packages)) {
  if (!location) continue;
  const name = location.split('node_modules/').at(-1);
  if (!allowed.has(metadata.license)) {
    throw new Error(`Review required: ${name}@${metadata.version} declares ${metadata.license ?? 'no license'}.`);
  }
  packages.set(`${name}@${metadata.version}`, metadata.license);
}
const lines = [
  '# Dependency licenses',
  '',
  'Generated from the application lockfile, including development and optional platform packages. Package distributions retain their upstream license texts. This inventory covers declared metadata.',
  '',
  '| Package and version | Declared SPDX license |',
  '| --- | --- |',
  ...[...packages].sort(([a], [b]) => a.localeCompare(b, 'en')).map(([name, license]) => `| \`${name}\` | ${license} |`),
  '',
];
const artifact = 'docs/dependency-licenses.md';
const report = lines.join('\n');
if (process.argv.includes('--write')) writeFileSync(artifact, report);
if (readFileSync(artifact, 'utf8') !== report) throw new Error('License inventory is stale. Regenerate it with npm run verify:licenses -- --write.');
console.log(`Verified ${packages.size} unique locked package versions against the approved SPDX list.`);
