import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { securityHeaders } from './security-headers.mjs';

const files = (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter(file => file.isFile() && !['sw.js', '_headers'].includes(file.name))
  .map(file => file.parentPath.slice(4) + '/' + file.name)
  .sort();
const hash = createHash('sha256');
for (const file of files) {
  hash.update(file);
  hash.update(await readFile('dist' + file));
}
const version = hash.digest('hex').slice(0, 20);
await writeFile('dist/sw.js', `/* Generated from the production app shell. */
const scope = new URL(self.registration.scope);
const prefix = 'renewal-radar-shell:' + scope.pathname + ':';
const cacheName = prefix + ${JSON.stringify(version)};
const assets = new Set(${JSON.stringify(files.map(file => '.' + file))}.map(file => new URL(file, scope).href));
const index = new URL('index.html', scope).href;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll([...assets].map(url =>
    new Request(url, { cache: 'reload', redirect: 'error', credentials: 'same-origin' })
  ))));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(prefix) && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin) return;
  const shell = request.mode === 'navigate' &&
    (url.pathname === scope.pathname || url.pathname === new URL(index).pathname);
  if (shell || assets.has(url.href)) {
    event.respondWith(caches.open(cacheName).then(cache => cache.match(shell ? index : url.href))
      .then(response => response || fetch(request)));
  }
});
`);

const headers = Object.entries(securityHeaders).map(([name, value]) => `  ${name}: ${value}`);
await writeFile('dist/_headers', ['/*', ...headers, '/sw.js', '  Cache-Control: no-cache', ''].join('\n'));
