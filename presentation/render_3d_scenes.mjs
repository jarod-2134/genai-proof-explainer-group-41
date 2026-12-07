/**
 * Headless Chrome + Three.js WebGL 2x Retina Render Pipeline
 * Serves presentation/ locally on an ephemeral port, captures all bespoke
 * 3D mathematical sculptures and full-bleed atmospheric backdrops into assets/rendered/,
 * and crops away Windows headless Chrome frame padding to pixel-exact W x H.
 */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, 'assets', 'rendered');
fs.mkdirSync(OUT_DIR, { recursive: true });

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
];
const BROWSER = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!BROWSER) {
  throw new Error('No Chromium/Edge browser found for headless WebGL rendering.');
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
};

const SCENES = [
  { name: 's01_cover', w: 2560, h: 1440 },
  { name: 's02_prism', w: 2560, h: 1440 },
  { name: 's03_pipeline', w: 2560, h: 1440 },
  { name: 'tier1_demorgan', w: 1400, h: 920 },
  { name: 'tier2_ivt', w: 1400, h: 920 },
  { name: 'tier3_tychonoff', w: 1400, h: 920 },
  { name: 's05_collapse', w: 2560, h: 1440 },
  { name: 's07_worlds_bg', w: 2560, h: 1440 },
  { name: 's10_horizon', w: 2560, h: 1440 },
  { name: 's11_closing', w: 2560, h: 1440 },
];

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  const rel = urlPath === '/' ? 'three_studio.html' : urlPath.replace(/^\/+/, '');
  const full = path.resolve(__dirname, rel);
  if (!full.startsWith(__dirname) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(full).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(full).pipe(res);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
console.log(`Serving Three.js studio on http://127.0.0.1:${port} using ${path.basename(BROWSER)}`);

const requested = process.argv.slice(2);
const targets = requested.length > 0 ? SCENES.filter((s) => requested.includes(s.name)) : SCENES;
const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'three-studio-'));

try {
  for (const sc of targets) {
    const rawPath = path.join(OUT_DIR, `_raw-${sc.name}.png`);
    const outPath = path.join(OUT_DIR, `three-${sc.name}.jpg`);
    const url = `http://127.0.0.1:${port}/three_studio.html?scene=${encodeURIComponent(sc.name)}&w=${sc.w}&h=${sc.h}`;
    // Oversize Chrome window slightly so Windows frame padding never shrinks the viewport below W x H
    await execFileAsync(
      BROWSER,
      [
        '--headless=new',
        '--no-first-run',
        '--no-default-browser-check',
        `--user-data-dir=${tmpProfile}`,
        '--hide-scrollbars',
        '--force-device-scale-factor=1',
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--use-gl=angle',
        `--window-size=${sc.w + 48},${sc.h + 140}`,
        '--virtual-time-budget=2500',
        `--screenshot=${rawPath}`,
        url,
      ],
      { timeout: 45000, maxBuffer: 8 * 1024 * 1024 }
    );
    // Exact crop [0, 0, sc.w, sc.h] and save crisp 4:4:4 JPEG (visually lossless, ~10x smaller PPTX)
    await execFileAsync(
      'python',
      [
        '-c',
        `from PIL import Image; im=Image.open(r'${rawPath}').convert('RGB'); im.crop((0,0,${sc.w},${sc.h})).save(r'${outPath}', format='JPEG', quality=93, subsampling=0, optimize=True)`,
      ],
      { timeout: 15000 }
    );
    fs.unlinkSync(rawPath);
    const stat = fs.statSync(outPath);
    console.log(`Rendered ${sc.name} (exact ${sc.w}x${sc.h}) -> ${path.basename(outPath)} (${Math.round(stat.size / 1024)} KB)`);
  }
} finally {
  server.close();
  fs.rmSync(tmpProfile, { recursive: true, force: true });
}
