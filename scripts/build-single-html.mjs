import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const outTmpDir = path.join(rootDir, 'dist-single');

execFileSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['vite', 'build', '--config', 'vite.singlefile.config.ts'],
  { cwd: rootDir, stdio: 'inherit', env: { ...process.env, NODE_ENV: 'production' } },
);

const indexHtmlPath = path.join(outTmpDir, 'index.html');
let html = fs.readFileSync(indexHtmlPath, 'utf8');

const cssPath = path.join(outTmpDir, 'bundle.css');
if (fs.existsSync(cssPath)) {
  const css = fs.readFileSync(cssPath, 'utf8').replace(/<\/style>/gi, '<\\/style>');
  html = html.replace(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi, () => `<style>${css}</style>`);
}

const jsPath = path.join(outTmpDir, 'bundle.js');
if (!fs.existsSync(jsPath)) {
  throw new Error('bundle.js was not generated in dist-single/');
}
const js = fs.readFileSync(jsPath, 'utf8').replace(/<\/script/gi, '<\\/script');

// Remove Vite-emitted script tag(s) referencing bundle.js and inject inline classic IIFE script before </body>
html = html.replace(/<script\b[^>]*src=["'][^"']*bundle\.js["'][^>]*>\s*<\/script>/gi, '');
html = html.replace(/<\/body>/i, () => `<script>${js}</script></body>`);

const targets = [
  path.join(rootDir, 'AETHERIA_RIFT.html'),
  path.join(rootDir, 'public', 'AETHERIA_RIFT.html'),
];

for (const dest of targets) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, html, 'utf8');
  const kb = Math.round(Buffer.byteLength(html, 'utf8') / 1024);
  console.log(`Built standalone HTML: ${path.relative(rootDir, dest)} (${kb} KB)`);
}

fs.rmSync(outTmpDir, { recursive: true, force: true });
