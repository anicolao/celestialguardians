import { resolve, extname } from 'node:path';
import { chromium } from '@playwright/test';
const prefix = process.env.PUBLIC_BASE_PATH || '/celestialguardians/review',
  root = resolve('build');
const types: Record<string, string> = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.html': 'text/html',
};
const server = Bun.serve({
  port: 5299,
  hostname: '127.0.0.1',
  async fetch(request) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith(prefix + '/')) return new Response('Not found', { status: 404 });
    const rel = decodeURIComponent(url.pathname.slice(prefix.length)),
      path = resolve(root, '.' + rel + (rel.endsWith('/') ? 'index.html' : ''));
    if (!path.startsWith(root + '/')) return new Response('Not found', { status: 404 });
    const file = Bun.file(path);
    if (!(await file.exists())) return new Response('Not found', { status: 404 });
    return new Response(file, {
      headers: { 'Content-Type': types[extname(path)] ?? 'application/octet-stream' },
    });
  },
});
const browser = await chromium.launch();
const page = await browser.newPage();
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('response', (r) => {
  if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
});
try {
  for (const route of ['/', '/reference/', '/gallery/', '/builder/', '/play/?table=ABCDEF12']) {
    const response = await page.goto(`http://127.0.0.1:5299${prefix}${route}`);
    if (response?.status() !== 200) throw Error(`Missing static route ${route}`);
    await page.locator('main').waitFor();
  }
  if (errors.length) throw Error(errors.join('\n'));
  console.log('Five direct static routes and their assets passed under the review prefix.');
} finally {
  await browser.close();
  await server.stop();
}
