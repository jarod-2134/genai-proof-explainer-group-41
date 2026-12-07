/**
 * Captures authentic high-DPI screenshots of:
 *   1. The running local Proof Explanation Studio UI (for Slide 02)
 *   2. Direct 2x Retina renders of actual Terra vs. Astra SVG worlds from runs/ via frontend/svg_renderer.js (for Slide 06)
 */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'assets', 'rendered');
fs.mkdirSync(OUT_DIR, { recursive: true });

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
];
const BROWSER = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!BROWSER) throw new Error('No Chromium/Edge browser found.');

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      await new Promise((resolve, reject) => {
        const req = http.get(url, (res) => {
          res.resume();
          if (res.statusCode === 200) resolve();
          else reject(new Error(`HTTP ${res.statusCode}`));
        });
        req.on('error', reject);
        req.setTimeout(1500, () => req.destroy(new Error('timeout')));
      });
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function captureCrop(tmpProfile, url, w, h, outPath, asJpg = false, padW = 48, padH = 140) {
  const raw = path.join(OUT_DIR, `_raw_${path.basename(outPath)}.png`);
  await execFileAsync(
    BROWSER,
    [
      '--headless=new',
      '--no-first-run',
      '--no-default-browser-check',
      `--user-data-dir=${tmpProfile}`,
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      `--window-size=${w + padW},${h + padH}`,
      '--virtual-time-budget=3500',
      `--screenshot=${raw}`,
      url,
    ],
    { timeout: 45000, maxBuffer: 8 * 1024 * 1024 }
  );
  const pyCode = asJpg
    ? `from PIL import Image; im=Image.open(r'${raw}').convert('RGB'); im.crop((0,0,${w},${h})).save(r'${outPath}', format='JPEG', quality=94, subsampling=0, optimize=True)`
    : `from PIL import Image; im=Image.open(r'${raw}'); im.crop((0,0,${w},${h})).save(r'${outPath}', optimize=True)`;
  await execFileAsync('python', ['-c', pyCode], { timeout: 15000 });
  fs.unlinkSync(raw);
  const kb = Math.round(fs.statSync(outPath).size / 1024);
  console.log(`Captured ${path.basename(outPath)} (${w}x${h}, ${kb} KB)`);
}

const PORT = 18765;
const pyServer = spawn('python', ['-m', 'backend.server', '--host', '127.0.0.1', '--port', String(PORT)], {
  cwd: REPO_ROOT,
  stdio: 'pipe',
});

// Tiny auxiliary HTTP server that serves a clean SVG showcase harness using real frontend/svg_renderer.js + runs/
const harnessServer = http.createServer((req, res) => {
  const u = new URL(req.url || '/', 'http://127.0.0.1');
  if (u.pathname === '/svg_renderer.js') {
    res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
    fs.createReadStream(path.join(REPO_ROOT, 'frontend', 'svg_renderer.js')).pipe(res);
    return;
  }
  if (u.pathname === '/run.json') {
    const proof = u.searchParams.get('proof');
    const model = u.searchParams.get('model');
    const p = path.join(REPO_ROOT, 'runs', proof, `${model}.json`);
    if (!fs.existsSync(p)) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    fs.createReadStream(p).pipe(res);
    return;
  }
  if (u.pathname === '/card') {
    const proof = u.searchParams.get('proof');
    const model = u.searchParams.get('model');
    const step = parseInt(u.searchParams.get('step') || '0', 10);
    const cw = parseInt(u.searchParams.get('w') || '1140', 10);
    const ch = parseInt(u.searchParams.get('h') || '680', 10);
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>
      html,body{margin:0;padding:0;background:#FAFAF8;overflow:hidden;font-family:"Bahnschrift","Segoe UI",Arial,sans-serif;}
      #stage{position:fixed;top:0;left:0;width:${cw}px;height:${ch}px;padding:8px;display:flex;align-items:center;justify-content:center;box-sizing:border-box;background:#FAFAF8;}
      #stage svg{max-width:100%;max-height:100%;width:100%;height:100%;display:block;}
    </style></head><body><div id="stage"></div>
    <script type="module">
      import { renderPlanToSvg } from '/svg_renderer.js';
      fetch('/run.json?proof=${encodeURIComponent(proof)}&model=${encodeURIComponent(model)}')
        .then(r => r.json())
        .then(run => {
          const eff = run.repairedDraft || run.revisedDraft || run.initialDraft;
          renderPlanToSvg(document.getElementById('stage'), eff.renderPlan, {
            stepIndex: ${step},
            activeProofRef: null,
          });
          const svg = document.querySelector('#stage svg');
          if (svg) {
            const c = eff.renderPlan.canvas || { width: 800, height: 440 };
            svg.setAttribute('viewBox', \`0 0 \${c.width} \${c.height}\`);
            svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
          }
        });
    </script></body></html>`;
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
    return;
  }
  res.writeHead(404); res.end('not found');
});

await new Promise((resolve) => harnessServer.listen(0, '127.0.0.1', resolve));
const hPort = harnessServer.address().port;
const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-cap-'));

try {
  await waitForServer(`http://127.0.0.1:${PORT}/api/bootstrap`);
  console.log(`Local Studio server ready on :${PORT}; SVG harness on :${hPort}`);

  // 1. Real Studio Explorer screenshot (exact unclipped responsive frame)
  await captureCrop(tmpProfile, `http://127.0.0.1:${PORT}/`, 1600, 940, path.join(OUT_DIR, 'studio-ui-main.png'), false, 16, 130);

  // 2. Real generated SVG worlds from Terra vs Astra (Tier 3 Tychonoff — exact unclipped fit)
  const captures = [
    ['tier3_tychonoff_ultrafilter', 'gpt-6.1-terra-medium', -1, 'svg-terra-t3.png'],
    ['tier3_tychonoff_ultrafilter', 'gpt-6.2-astra-xhigh', -1, 'svg-astra-t3.png'],
  ];
  for (const [proof, model, step, outName] of captures) {
    const url = `http://127.0.0.1:${hPort}/card?proof=${proof}&model=${model}&step=${step}&w=1200&h=668`;
    await captureCrop(tmpProfile, url, 1200, 668, path.join(OUT_DIR, outName), false, 48, 140);
  }
} finally {
  pyServer.kill();
  harnessServer.close();
  fs.rmSync(tmpProfile, { recursive: true, force: true });
}
