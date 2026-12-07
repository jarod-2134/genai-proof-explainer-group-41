/**
 * Captures authentic high-DPI zoomed spotlights of:
 *   1. Real Studio Lean 4 Source + ProofRecord Grounding rail (zoom-lean-grounding.png)
 *   2. Real Studio Model Switcher + Compiled 2-page Paper stage (zoom-paper-stage.png)
 *   3. Surgical zoomed crops of Terra vs. Astra Tier-3 Tychonoff SVG worlds (svg-terra-crop.png, svg-astra-crop.png)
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

async function captureViewport(tmpProfile, url, w, h, scale, rawPath, padW = 48, padH = 140) {
  await execFileAsync(
    BROWSER,
    [
      '--headless=new',
      '--no-first-run',
      '--no-default-browser-check',
      `--user-data-dir=${tmpProfile}`,
      '--hide-scrollbars',
      `--force-device-scale-factor=${scale}`,
      `--window-size=${w + padW},${h + padH}`,
      '--virtual-time-budget=3500',
      `--screenshot=${rawPath}`,
      url,
    ],
    { timeout: 45000, maxBuffer: 12 * 1024 * 1024 }
  );
}

const PORT = 18765;
const pyServer = spawn('python', ['-m', 'backend.server', '--host', '127.0.0.1', '--port', String(PORT)], {
  cwd: REPO_ROOT,
  stdio: 'pipe',
});

// Auxiliary harness serving exact zoomed SVG viewBox crops via real frontend/svg_renderer.js + runs/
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
  if (u.pathname === '/crop') {
    const proof = u.searchParams.get('proof');
    const model = u.searchParams.get('model');
    const vb = u.searchParams.get('vb') || '0 0 800 440';
    const cw = parseInt(u.searchParams.get('w') || '1160', 10);
    const ch = parseInt(u.searchParams.get('h') || '420', 10);
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>
      html,body{margin:0;padding:0;background:#FAFAF8;overflow:hidden;font-family:"Bahnschrift","Segoe UI",Arial,sans-serif;}
      #stage{position:fixed;top:0;left:0;width:${cw}px;height:${ch}px;padding:6px;display:flex;align-items:center;justify-content:center;box-sizing:border-box;background:#FAFAF8;}
      #stage svg{width:100%;height:100%;display:block;}
    </style></head><body><div id="stage"></div>
    <script type="module">
      import { renderPlanToSvg } from '/svg_renderer.js';
      fetch('/run.json?proof=${encodeURIComponent(proof)}&model=${encodeURIComponent(model)}')
        .then(r => r.json())
        .then(run => {
          const eff = run.repairedDraft || run.revisedDraft || run.initialDraft;
          renderPlanToSvg(document.getElementById('stage'), eff.renderPlan, {
            stepIndex: -1,
            activeProofRef: null,
          });
          const svg = document.querySelector('#stage svg');
          if (svg) {
            svg.setAttribute('viewBox', '${vb}');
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

  // 1. Capture live Studio at 2x Retina (1600x940 -> 3200x1880) and extract two crisp, zoomed spotlights
  const rawStudio = path.join(OUT_DIR, '_raw_studio_2x.png');
  await captureViewport(tmpProfile, `http://127.0.0.1:${PORT}/`, 1600, 940, 2, rawStudio, 16, 130);

  const zoomLeftOut = path.join(OUT_DIR, 'zoom-lean-grounding.png');
  const zoomRightOut = path.join(OUT_DIR, 'zoom-paper-stage.png');
  const pyCropStudio = `
from PIL import Image
im = Image.open(r'${rawStudio}')
# At 2x scale of 1600x940 viewport:
# Left rail (Lean 4 Source + ProofRecord Grounding): x=76..636 -> 152..1272 (w=1120), y=212..896 -> 424..1792 (h=1368)
# Crop tightly to Lean 4 Formal Source + Expressions + Proof Events (readable 1.56 ratio: 1124 x 720 -> resize crisp 1124x720? No, keep native crisp pixels!)
# Actually Lean Source (212..424) + ProofRecord top (440..796) = y=206..804 -> 412..1608 (h=1196), x=72..640 -> 144..1280 (w=1136)
# Wait: aspect ratio 1136/1196 is tall; let's crop Lean Source + Expressions + Proof Events tightly:
left_box = (146, 416, 1278, 1612) # 1132 x 1196 (0.9465) -> wait let's check clean 1.52 ratio by including panel padding or capturing Lean+ProofRecord separately!
# Actually at 1600x940, right stage panel (Model Switcher + Paper header + Theorem 1) is x=650..1532 (1300..3064 = 1764px wide), y=208..922 (416..1844 = 1428px tall)
# Let's crop Left = Lean 4 Formal Source + ProofRecord Grounding (1134 x 1190 -> clean square-ish spotlight)
# Let's crop Right = Model/Format Switcher + Theorem 1 Formal Paper (1764 x 1360 -> crisp 1.30 ratio)
im.crop((148, 414, 1276, 1524)).save(r'${zoomLeftOut}', optimize=True)
im.crop((1302, 414, 3054, 1744)).save(r'${zoomRightOut}', optimize=True)
print('zoom-lean-grounding:', Image.open(r'${zoomLeftOut}').size)
print('zoom-paper-stage:', Image.open(r'${zoomRightOut}').size)
`;
  await execFileAsync('python', ['-c', pyCropStudio], { timeout: 15000 });
  fs.unlinkSync(rawStudio);

  // 2. Surgical zoomed crops of Terra vs. Astra Tier-3 Tychonoff SVG worlds (zero dead header/footer slop!)
  const crops = [
    { proof: 'tier3_tychonoff_ultrafilter', model: 'gpt-6.1-terra-medium', vb: '12 136 776 274', w: 1164, h: 411, out: 'svg-terra-crop.png' },
    { proof: 'tier3_tychonoff_ultrafilter', model: 'gpt-6.2-astra-xhigh',  vb: '16 68 768 302',  w: 1152, h: 453, out: 'svg-astra-crop.png' },
  ];
  for (const c of crops) {
    const raw = path.join(OUT_DIR, `_raw_${c.out}`);
    const outPath = path.join(OUT_DIR, c.out);
    const url = `http://127.0.0.1:${hPort}/crop?proof=${c.proof}&model=${c.model}&vb=${encodeURIComponent(c.vb)}&w=${c.w}&h=${c.h}`;
    await captureViewport(tmpProfile, url, c.w, c.h, 1, raw, 48, 140);
    await execFileAsync(
      'python',
      ['-c', `from PIL import Image; im=Image.open(r'${raw}'); im.crop((0,0,${c.w},${c.h})).save(r'${outPath}', optimize=True)`],
      { timeout: 15000 }
    );
    fs.unlinkSync(raw);
    const kb = Math.round(fs.statSync(outPath).size / 1024);
    console.log(`Captured ${c.out} (${c.w}x${c.h}, ${kb} KB)`);
  }
} finally {
  pyServer.kill();
  harnessServer.close();
  fs.rmSync(tmpProfile, { recursive: true, force: true });
}
