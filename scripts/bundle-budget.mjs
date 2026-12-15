import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const budget = 250_000;
const files = readdirSync('dist/assets').filter(name => name.endsWith('.js'));
if (!files.length) throw new Error('No production JavaScript was found. Run npm run build.');
const bytes = files.reduce((size, name) => size + gzipSync(readFileSync(`dist/assets/${name}`)).byteLength, 0);
console.log(`Gzipped production JavaScript: ${bytes} bytes / ${budget} bytes`);
if (bytes > budget) process.exitCode = 1;
