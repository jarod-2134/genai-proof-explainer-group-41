const pptxgen = require('pptxgenjs');
const fs = require('node:fs');
const path = require('node:path');

// Real measured metrics from runs/summary.json
const summaryPath = path.join(__dirname, '..', 'runs', 'summary.json');
const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf-8'));

function findRow(tier, modelSubstr) {
  return summary.rows.find((r) => r.tier === tier && r.modelId.includes(modelSubstr));
}

const t1Terra = findRow(1, 'terra');
const t1Astra = findRow(1, 'astra');
const t2Terra = findRow(2, 'terra');
const t2Astra = findRow(2, 'astra');
const t3Terra = findRow(3, 'terra');
const t3Astra = findRow(3, 'astra');
const aggTerra = summary.byModel['gpt-6.1-terra (medium)'];
const aggAstra = summary.byModel['gpt-6.2-astra (xhigh)'];

const RENDER_DIR = path.join(__dirname, 'assets', 'rendered');
const R = (file) => path.join(RENDER_DIR, file);

const pptx = new pptxgen();
pptx.layout = 'LAYOUT_WIDE'; // 13.333" x 7.5"
pptx.title = 'Proof Explanation Studio — Demo & Results';
pptx.author = '4036GENAIY Research Project Team';
pptx.subject = 'Noir Atmospheric Mathematical Exhibition · 3D Three.js + Python Telemetry';
pptx.lang = 'en-GB';
pptx.theme = { headFontFace: 'Bahnschrift', bodyFontFace: 'Segoe UI', lang: 'en-GB' };

const S = pptx.ShapeType;

// Noir Atmospheric Editorial Palette (6-digit hex only, no '#')
// Synthesizes Breakslide obsidian minimalism + Supercar telemetry + Cinematic glacial-teal atmosphere
const C = {
  bg: '090C10',          // deep matte obsidian canvas
  glass: '0D131A',       // smoked dark glass card
  glassHi: '121D26',     // active smoked glass card
  rule: '1D2834',        // subtle architectural hairline
  ruleHi: '2E4554',      // highlighted structural hairline
  white: 'F3F6F9',       // crisp bone-white headlines
  ink: 'D6E0E8',         // bright readable body
  silver: '8E9EAA',      // secondary metadata / Terra comparison
  muted: '566472',       // quiet inactive HUD nav
  ghost: '16202A',       // subtle Breakslide ghosted shadow/watermark
  cyan: '4AC6D2',        // signature atmospheric glacial ice-cyan
  cyanBright: '7EE8F2',  // high-contrast highlight / telemetry tip
  cyanDeep: '1E5E6A',    // secondary chart tone (Astra v1)
  barTerra1: '2A3542',   // Terra v1 bar
  barTerra2: '6B7D8E',   // Terra v2 bar
  alert: 'C46C64',       // restrained muted coral-oxblood (errors only)
  alertBg: '1F1315',     // deep muted error marker tint
};

const REFS = {
  shneiderman: 'https://doi.org/10.1145/1323688.1323689',
  nakakoji: 'https://www.researchgate.net/publication/228940834_Meanings_of_Tools_Support_and_Uses_for_Creative_Design_Processes',
  gentner: 'https://groups.psych.northwestern.edu/gentner/papers/Gentner83.2b.pdf',
  ainsworth: 'https://doi.org/10.1016/j.learninstruc.2006.03.001',
  protegi: 'https://aclanthology.org/2023.emnlp-main.494/',
  textgrad: 'https://www.nature.com/articles/s41586-025-08661-4',
  paperproof: 'https://github.com/Paper-Proof/paperproof',
  proofwidgets: 'https://github.com/leanprover-community/ProofWidgets4',
  leantutor: 'https://arxiv.org/abs/2506.08321',
  mathlib: 'https://github.com/leanprover-community/mathlib4/tree/c2eaf807294d861704d89fbb9b72dba704741f0a',
};

const NAV_ITEMS = [
  { key: 'CONCEPT', label: 'CONCEPT' },
  { key: 'PIPELINE', label: 'PIPELINE' },
  { key: 'LADDER', label: 'LADDER' },
  { key: 'BASELINE', label: 'BASELINE' },
  { key: 'DATA', label: 'BENCHMARK' },
  { key: 'PAPERS', label: 'PAPERS' },
  { key: 'STUDY', label: 'STUDY' },
  { key: 'ROADMAP', label: 'ROADMAP' },
  { key: 'SOURCES', label: 'SOURCES' },
];

function txt(slide, value, x, y, w, h, size = 14, opts = {}) {
  slide.addText(value, {
    x, y, w, h,
    fontFace: opts.fontFace || 'Segoe UI',
    fontSize: size,
    color: opts.color || C.ink,
    bold: Boolean(opts.bold),
    italic: Boolean(opts.italic),
    align: opts.align || 'left',
    valign: opts.valign || 'top',
    margin: opts.margin !== undefined ? opts.margin : 0,
    charSpacing: opts.charSpacing,
    lineSpacingMultiple: opts.lineSpacingMultiple || 1.12,
    paraSpaceAfter: opts.paraSpaceAfter !== undefined ? opts.paraSpaceAfter : 0,
    hyperlink: opts.hyperlink,
    rotate: opts.rotate,
  });
}

function ruleH(slide, x, y, w, color = C.rule, width = 0.85) {
  slide.addShape(S.line, { x, y, w, h: 0, line: { color, width } });
}

function ruleV(slide, x, y, h, color = C.rule, width = 0.85) {
  slide.addShape(S.line, { x, y, w: 0, h, line: { color, width } });
}

function arrowH(slide, x1, y, x2, color = C.cyan, width = 1.5) {
  slide.addShape(S.line, {
    x: x1, y, w: Math.max(0.05, x2 - x1), h: 0,
    line: { color, width, endArrowType: 'triangle' },
  });
}

function arrowV(slide, x, y1, y2, color = C.cyan, width = 1.6) {
  slide.addShape(S.line, {
    x, y: y1, w: 0, h: Math.max(0.05, y2 - y1),
    line: { color, width, endArrowType: 'triangle' },
  });
}

function rect(slide, x, y, w, h, opts = {}) {
  const fillColor = opts.fill || C.glass;
  const fillObj = opts.transparency !== undefined
    ? { color: fillColor, transparency: opts.transparency }
    : { color: fillColor };
  const lineObj = opts.border
    ? { color: opts.border, width: opts.lineWidth || 0.75, transparency: opts.borderTransparency || 0 }
    : { color: fillColor, width: 0 };
  slide.addShape(opts.round ? S.roundRect : S.rect, {
    x, y, w, h,
    fill: fillObj,
    line: lineObj,
    rectRadius: opts.round ? (opts.radius || 0.35) : undefined,
  });
}

function dot(slide, cx, cy, d, fill = C.cyan, border = null, lw = 1.0) {
  slide.addShape(S.ellipse, {
    x: cx - d / 2, y: cy - d / 2, w: d, h: d,
    fill: { color: fill },
    line: border ? { color: border, width: lw } : { color: fill, width: 0 },
  });
}

// Breakslide-inspired minimal corner registration bracket (top-left of a hero callout)
function cornerBracket(slide, x, y, len = 0.24, color = C.cyan, lw = 1.2) {
  ruleH(slide, x, y, len, color, lw);
  ruleV(slide, x, y, len, color, lw);
}

// Shared perimeter cinematic HUD (Image 3 edge tabs + minimalist top rail + Breakslide dots)
function addHudFrame(slide, activeKey, num, statusPillText = 'MATHLIB4 · C2EAF80', accentColor = C.cyan) {
  // Flush top-left vertical edge tab (signature Image 3 anchor!)
  rect(slide, 0, 0.28, 0.14, 0.56, { fill: accentColor });

  // Top minimalist horizontal navigation rail
  let nx = 0.65;
  NAV_ITEMS.forEach((item) => {
    const isAct = item.key === activeKey;
    const itemW = item.label.length * 0.096 + 0.30;
    txt(slide, item.label, nx, 0.42, itemW, 0.24, 8.2, {
      fontFace: 'Bahnschrift',
      bold: isAct,
      color: isAct ? C.white : C.muted,
      charSpacing: 1.2,
    });
    if (isAct) {
      ruleH(slide, nx, 0.68, itemW - 0.22, accentColor, 1.4);
    }
    nx += itemW + 0.06;
  });

  // Top-right sleek dark-glass status capsule (echoing Image 3's top-right bar)
  rect(slide, 10.42, 0.36, 2.26, 0.34, {
    fill: C.glass, transparency: 25, border: C.ruleHi, lineWidth: 0.75, round: true, radius: 0.45,
  });
  dot(slide, 10.62, 0.53, 0.08, accentColor);
  txt(slide, statusPillText, 10.76, 0.41, 1.84, 0.24, 8.5, {
    fontFace: 'Consolas', color: C.silver, align: 'left', valign: 'mid',
  });

  // Bottom perimeter rail
  // Bottom-left subtle glacial micro-badge (echoing Image 3's bottom-left tag)
  rect(slide, 0.65, 6.98, 2.38, 0.28, { fill: C.glass, transparency: 22, border: C.rule, lineWidth: 0.6 });
  rect(slide, 0.65, 6.98, 0.06, 0.28, { fill: accentColor });
  txt(slide, '4036GENAIY · LEIDEN UNIV.', 0.80, 7.01, 2.18, 0.22, 8.0, {
    fontFace: 'Bahnschrift', color: C.silver, charSpacing: 0.9, valign: 'mid',
  });

  // Bottom-center Breakslide 4-phase progress dots
  const phase = num <= 3 ? 0 : num <= 5 ? 1 : num <= 8 ? 2 : 3;
  for (let d = 0; d < 4; d++) {
    const cx = 6.38 + d * 0.19;
    dot(slide, cx, 7.12, d === phase ? 0.08 : 0.055, d === phase ? accentColor : C.muted);
  }

  // Bottom-right slide index + flush bottom vertical accent edge tab (signature Image 3 anchor!)
  txt(slide, `${String(num).padStart(2, '0')} / 11`, 11.42, 7.00, 1.04, 0.24, 9.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.silver, align: 'right', charSpacing: 1.0,
  });
  rect(slide, 12.64, 6.76, 0.16, 0.74, { fill: accentColor });
}

function addNoirSlide(opts) {
  const { bgImage, activeKey, num, title, accentTitle, statusPill, accentColor = C.cyan } = opts;
  const slide = pptx.addSlide();
  slide.background = { color: C.bg };
  if (bgImage) {
    slide.addImage({ path: bgImage, x: 0, y: 0, w: 13.333, h: 7.5 });
  }
  addHudFrame(slide, activeKey, num, statusPill, accentColor);

  // Clean headline block (supports rich two-tone white + accent inline title!)
  if (accentTitle) {
    slide.addText(
      [
        { text: title, options: { fontFace: 'Bahnschrift', fontSize: 28, bold: true, color: C.white } },
        { text: accentTitle, options: { fontFace: 'Bahnschrift', fontSize: 28, bold: true, color: accentColor } },
      ],
      { x: 0.65, y: 0.90, w: 12.03, h: 0.56, margin: 0, valign: 'mid' }
    );
  } else {
    txt(slide, title, 0.65, 0.90, 12.03, 0.56, 28, {
      fontFace: 'Bahnschrift', bold: true, color: C.white, valign: 'mid',
    });
  }
  return slide;
}

// =========================================================================
// SLIDE 01 — FULL-BLEED CINEMATIC COVER (Image 3 "ONE LAST FLIGHT" DNA!)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.bg };
  s.addImage({ path: R('three-s01_cover.jpg'), x: 0, y: 0, w: 13.333, h: 7.5 });

  // Perimeter HUD (top-left flush tab, minimal nav, top-right capsule, bottom-right flush tab)
  addHudFrame(s, 'CONCEPT', 1, 'MATHLIB4 · C2EAF80', C.cyan);

  // Breakslide corner registration bracket framing hero display type
  cornerBracket(s, 0.62, 1.92, 0.34, C.white, 1.4);

  // Subtle dark ghosted typography echo behind hero wordmark (Breakslide signature!)
  txt(s, 'PROOF', 0.80, 2.04, 5.40, 1.10, 56, {
    fontFace: 'Century Gothic', bold: true, color: '0D1A22', charSpacing: 2.0,
  });

  // Layered bold cinematic hero stack (Image 3 "ONE / LAST / FLIGHT" rhythm — cleanly clearing the 3D crystal!)
  txt(s, 'PROOF', 0.74, 1.98, 5.40, 1.10, 56, {
    fontFace: 'Century Gothic', bold: true, color: C.white, charSpacing: 2.0,
  });
  txt(s, 'EXPLANATION', 0.74, 2.98, 5.40, 0.86, 40, {
    fontFace: 'Century Gothic', bold: true, color: C.cyan, charSpacing: 1.0,
  });
  txt(s, 'STUDIO', 0.74, 3.74, 5.40, 1.10, 56, {
    fontFace: 'Century Gothic', bold: true, color: C.white, charSpacing: 2.0,
  });

  // Subtle telemetry descriptor right beneath hero wordmark
  txt(s, 'FROM LEAN 4 PROOFS TO FORMAL PAPERS & VISUAL WORLDS', 0.78, 4.92, 5.60, 0.34, 9.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.silver, charSpacing: 1.5,
  });

  // Right-side floating atmospheric metadata block (directly echoing Image 3's right callout!)
  rect(s, 8.64, 2.26, 4.04, 2.74, {
    fill: C.bg, transparency: 24, border: C.ruleHi, lineWidth: 0.7,
  });
  rect(s, 8.64, 2.26, 0.06, 2.74, { fill: C.cyan });

  txt(s, 'DEMO & RESULTS', 8.92, 2.48, 3.55, 0.40, 18, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, charSpacing: 1.2,
  });

  // Inline telemetry timestamp strip ("DEC 2026 | 4036GENAIY | LEIDEN")
  txt(s, 'DEC 2026', 8.92, 2.96, 0.88, 0.28, 9.5, { fontFace: 'Consolas', color: C.silver, valign: 'mid' });
  rect(s, 9.86, 2.96, 1.16, 0.28, { fill: C.cyan });
  txt(s, '4036GENAIY', 9.86, 2.96, 1.16, 0.28, 8.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.bg, align: 'center', valign: 'mid', charSpacing: 0.5,
  });
  txt(s, 'LEIDEN UNIV.', 11.16, 2.96, 1.32, 0.28, 9.5, { fontFace: 'Consolas', color: C.silver, valign: 'mid' });

  txt(s, '3 compact Mathlib4 proofs (≤ 9 lines)\n2 reasoning tiers · 6 verified ≤ 2 pp PDFs', 8.92, 3.42, 3.56, 0.68, 11.5, {
    color: C.ink, lineSpacingMultiple: 1.32,
  });

  // Twin sleek telemetry indicator badges (echoing Image 3's PLAY / TRAILER button pair!)
  rect(s, 8.92, 4.30, 1.66, 0.42, { fill: C.cyan });
  txt(s, '▸  TERRA vs. ASTRA', 8.92, 4.30, 1.66, 0.42, 9.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.bg, align: 'center', valign: 'mid', charSpacing: 0.6,
  });
  rect(s, 10.72, 4.30, 1.68, 0.42, { fill: C.bg, transparency: 25, border: C.white, lineWidth: 0.9 });
  txt(s, '≤ 2 PP LATEX PDF', 10.72, 4.30, 1.68, 0.42, 9.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, align: 'center', valign: 'mid', charSpacing: 0.6,
  });

  s.addNotes(
    'SLIDE 01 — OPENING (0:45)\n' +
    '- Introduce Proof Explanation Studio: our research project asks whether an LLM can turn existing, verified Lean 4 proofs into optimal, mathematically faithful explanations for a specific reader.\n' +
    '- Today we share our working prototype, a 3-tier compact proof benchmark (all <= 9 lines so readers never get tired), our Qwen3.5-0.8B failed baseline case, real benchmark runs comparing GPT-6.1 Terra (medium) vs GPT-6.2 Astra (xhigh), 6 compiled monochrome <= 2-page formal academic PDFs, and our blinded human study.'
  );
}

// =========================================================================
// SLIDE 02 — CORE IDEA (Full-bleed 3D Kernel Prism Refracting Into 3 Layers)
// =========================================================================
{
  const s = addNoirSlide({
    bgImage: R('three-s02_prism.jpg'),
    activeKey: 'CONCEPT',
    num: 2,
    title: 'Formal validity ',
    accentTitle: '≠ human understanding',
    statusPill: 'CST · 3-LAYER SPEC',
  });

  // Left: Smoked-glass verbatim Lean 4 input block
  txt(s, 'INPUT · OPAQUE TACTIC', 0.65, 1.68, 4.00, 0.26, 9.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.silver, charSpacing: 1.4,
  });
  rect(s, 0.65, 2.02, 4.02, 2.98, {
    fill: C.glass, transparency: 14, border: C.ruleHi, lineWidth: 0.85,
  });
  cornerBracket(s, 0.65, 2.02, 0.20, C.cyan, 1.2);
  txt(
    s,
    'theorem isCompact_pi_infinite … := by\n  simp only [\n    isCompact_iff_ultrafilter_le_nhds,\n    nhds_pi, le_pi, le_principal_iff]\n  intro h f hfs\n  …\n  choose x hx using this\n  exact ⟨x, fun i => (hx i).left, …⟩',
    0.84, 2.16, 3.68, 2.70, 10.0,
    { fontFace: 'Consolas', color: C.ink, valign: 'mid', lineSpacingMultiple: 1.32 }
  );
  txt(s, 'Verified by kernel.\nOpaque to the reader.', 0.65, 5.20, 4.02, 0.66, 13.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, lineSpacingMultiple: 1.2,
  });

  // Center subtle label above the 3D kernel prism
  txt(s, 'CST REFRACTION ››', 4.90, 2.06, 1.95, 0.26, 9.0, {
    fontFace: 'Bahnschrift', bold: true, color: C.cyan, align: 'center', charSpacing: 1.2,
  });

  // Right: 3 Smoked-Glass Architectural Strata aligned with the 3D refracted beams
  txt(s, 'THREE-LAYER ARCHITECTURE', 7.02, 1.68, 5.66, 0.26, 9.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.cyan, charSpacing: 1.4,
  });

  const strata = [
    { y: 2.02, bar: C.silver, tag: '01 · FIXED', title: 'Mathlib4 ProofRecord', sub: 'SHA-256 hash · scopes · axioms', hi: false },
    { y: 3.30, bar: C.cyan, tag: '02 · OPEN', title: 'AI Exposition & World', sub: 'Formal proof prose · visual mapping · limits', hi: true },
    { y: 4.58, bar: C.silver, tag: '03 · SAFE', title: '2-Page PDF + v1 SVG', sub: 'Monochrome LaTeX · 8 SVG tools · ToolRequests', hi: false },
  ];
  strata.forEach((st) => {
    rect(s, 7.02, st.y, 5.66, 1.06, {
      fill: st.hi ? C.glassHi : C.glass,
      transparency: st.hi ? 10 : 16,
      border: st.hi ? C.cyan : C.ruleHi,
      lineWidth: st.hi ? 1.0 : 0.75,
    });
    rect(s, 7.02, st.y, 0.08, 1.06, { fill: st.bar });
    txt(s, st.tag, 7.28, st.y + 0.14, 1.40, 0.24, 9.0, {
      fontFace: 'Bahnschrift', bold: true, color: st.hi ? C.cyan : C.silver, charSpacing: 1.1,
    });
    txt(s, st.title, 7.28, st.y + 0.38, 5.18, 0.34, 15.5, {
      fontFace: 'Bahnschrift', bold: true, color: C.white,
    });
    txt(s, st.sub, 7.28, st.y + 0.72, 5.18, 0.26, 11.0, { color: C.silver });
  });

  txt(s, 'Shneiderman (2007) Creativity Support  ·  Nakakoji (2006) Dumbbells & Skis', 0.65, 6.26, 12.03, 0.30, 10.5, {
    color: C.silver,
  });

  s.addNotes(
    'SLIDE 02 — CORE IDEA & CST FRAMING (0:55)\n' +
    '- Lean 4 proves theorems while compressing mathematical insight behind terse tactics like `compl_sup` or `simp only`.\n' +
    '- Framing via Shneiderman (2007): explanation authoring is an ill-defined creative task. Via Nakakoji (2006), the tool acts as Dumbbells (helping readers internalize why hypotheses matter) and Skis (exploring formal expositions and worlds impossible to hand-craft).\n' +
    '- Unlike Paperproof (fixed proof tree) or LeanTutor (proof authoring), our input proof already exists. We fix the formal math (SHA-256 ProofRecord), leave the explanation open, and enforce safe deterministic outputs (monochrome <= 2-page PDFs + 8-primitive SVG + logged ToolRequests).'
  );
}

// =========================================================================
// SLIDE 03 — WORKING PROTOTYPE (3D Perspective CAD Grid + Glass Pipeline)
// =========================================================================
{
  const s = addNoirSlide({
    bgImage: R('three-s03_pipeline.jpg'),
    activeKey: 'PIPELINE',
    num: 3,
    title: 'Working pipeline & ',
    accentTitle: '4-mode local studio',
    statusPill: 'LIVE · 127.0.0.1:8000',
  });

  // Top sleek dark-glass pipeline nodes floating over the 3D CAD grid
  const nodes = [
    { x: 0.65, w: 2.15, hi: false, end: false, t: 'ProofRecord', s: 'Mathlib4 JSON' },
    { x: 3.34, w: 2.20, hi: true, end: false, t: 'LLM Draft', s: 'v1 → critique → v2' },
    { x: 6.08, w: 2.28, hi: false, end: false, t: 'Validator Gate', s: 'Hash · IDs · Scopes' },
    { x: 8.92, w: 3.76, hi: false, end: true, t: '2-Page PDF + Studio', s: 'LaTeX PDF · 8 SVG tools' },
  ];
  nodes.forEach((n, i) => {
    rect(s, n.x, 1.84, n.w, 1.22, {
      fill: n.hi ? C.glassHi : n.end ? '0F1D26' : C.glass,
      transparency: n.hi ? 10 : 14,
      border: n.hi ? C.cyan : n.end ? C.white : C.ruleHi,
      lineWidth: n.hi || n.end ? 1.1 : 0.8,
    });
    if (n.hi) rect(s, n.x, 1.84, n.w, 0.05, { fill: C.cyan });
    txt(s, n.t, n.x + 0.12, 2.04, n.w - 0.24, 0.38, 15, {
      fontFace: 'Bahnschrift', bold: true, color: n.hi ? C.cyanBright : C.white, align: 'center', valign: 'mid',
    });
    txt(s, n.s, n.x + 0.12, 2.48, n.w - 0.24, 0.34, 11.0, {
      color: C.silver, align: 'center', valign: 'mid',
    });
    if (i < 3) arrowH(s, n.x + n.w + 0.08, 2.45, nodes[i + 1].x - 0.08, C.cyan, 1.5);
  });

  // Muted coral 1-step schema repair feedback arc under Validator Gate -> LLM Draft
  ruleV(s, 7.22, 3.06, 0.56, C.alert, 1.3);
  ruleH(s, 4.44, 3.62, 2.78, C.alert, 1.3);
  s.addShape(S.line, {
    x: 4.44, y: 3.06, w: 0, h: 0.56, flipV: true,
    line: { color: C.alert, width: 1.3, endArrowType: 'triangle' },
  });
  txt(s, 'Reject → bounded 1-step repair', 4.44, 3.68, 2.84, 0.28, 10.0, {
    fontFace: 'Bahnschrift', bold: true, color: C.alert, align: 'center', charSpacing: 0.4,
  });

  // Sleek dark-glass telemetry CLI ribbon
  rect(s, 0.65, 4.24, 12.03, 0.44, {
    fill: C.glass, transparency: 18, border: C.rule, lineWidth: 0.75,
  });
  rect(s, 0.65, 4.24, 0.08, 0.44, { fill: C.cyan });
  txt(s, 'python -m backend.server    ·    http://127.0.0.1:8000    ·    7/7 UNIT TESTS PASS', 0.90, 4.30, 11.60, 0.32, 10.5, {
    fontFace: 'Consolas', bold: true, color: C.cyanBright, valign: 'mid',
  });

  // 4 clean studio mode panels
  const modes = [
    ['01', 'Studio Explorer', 'Formal PDF + SVG links'],
    ['02', 'Astra vs. Terra', 'Side-by-side + metrics'],
    ['03', 'Qwen 0.8B Case', 'Baseline failure record'],
    ['04', 'Human Study', 'Blinded 0–6 protocol'],
  ];
  modes.forEach(([num, title, sub], i) => {
    const x = 0.65 + i * 3.06;
    rect(s, x, 4.96, 2.85, 1.68, {
      fill: C.glass, transparency: 22, border: C.rule, lineWidth: 0.7,
    });
    txt(s, num, x + 0.18, 5.10, 0.90, 0.48, 24, {
      fontFace: 'Bahnschrift', bold: true, color: C.cyan,
    });
    txt(s, title, x + 0.18, 5.66, 2.50, 0.36, 15, {
      fontFace: 'Bahnschrift', bold: true, color: C.white,
    });
    txt(s, sub, x + 0.18, 6.06, 2.50, 0.38, 11.5, { color: C.silver });
  });

  s.addNotes(
    'SLIDE 03 — WORKING PROTOTYPE (1:00)\n' +
    '- Zero external server installs: pure Python 3 stdlib backend serves the 4-mode workbench and compiled PDFs.\n' +
    '- Highlight the repair loop: the deterministic validator checks SHA-256 proof hashes, Lean reference IDs, hypothesis scopes, and v1 SVG tool bounds. Invalid output is blocked from rendering and given at most 1 bounded repair pass.\n' +
    '- Walk briefly through the 4 live tabs we can demo: Explorer, Astra vs Terra, Qwen 0.8B Case, and Human Study.'
  );
}

// =========================================================================
// SLIDE 04 — 3-TIER PROOF LADDER (BESPOKE THREE.JS 3D MATHEMATICAL GALLERY!)
// =========================================================================
{
  const s = addNoirSlide({
    bgImage: null,
    activeKey: 'LADDER',
    num: 4,
    title: 'Three Mathlib4 proofs — ',
    accentTitle: 'rising depth, ≤ 9 lines',
    statusPill: '3D THREE.JS SCULPTURES',
  });

  const tiers = [
    {
      num: '01', lvl: 'TRIVIAL', lines: 2,
      title: 'De Morgan', decl: 'Set.compl_union',
      img: R('three-tier1_demorgan.jpg'),
      code: 'theorem compl_union (s t : Set α) :\n  (s ∪ t)ᶜ = sᶜ ∩ tᶜ := compl_sup',
      focus: 'Boolean algebra delegation',
      who: '1st-year undergrad',
      accent: false,
    },
    {
      num: '02', lvl: 'COLLEGE-HARD', lines: 8,
      title: 'Preconnected IVT', decl: 'intermediate_value_univ₂',
      img: R('three-tier2_ivt.jpg'),
      code: 'obtain ⟨x, _, hfg, hgf⟩ := isPreconnected_closed_iff.1 …\nexact ⟨x, le_antisymm hfg hgf⟩',
      focus: 'Closed cover · no bisection',
      who: 'College math student',
      accent: false,
    },
    {
      num: '03', lvl: 'PROFESSOR-HARD', lines: 9,
      title: 'Tychonoff', decl: 'isCompact_pi_infinite',
      img: R('three-tier3_tychonoff.jpg'),
      code: 'simp only [isCompact_iff_ultrafilter_le_nhds, …]\nchoose x hx using this; exact ⟨x, …⟩',
      focus: 'Ultrafilters + Axiom of Choice',
      who: 'Math faculty / PhD',
      accent: true,
    },
  ];

  tiers.forEach((tr, i) => {
    const x = 0.65 + i * 4.14;
    const cardW = 3.74;
    // Exact 1400x920 (ratio 1.5217) -> w=3.74, h=2.458
    const imgH = 2.46;

    // Top gallery sculpture card (Breakslide dark monochrome studio gallery + Three.js 3D math!)
    rect(s, x - 0.02, 1.62, cardW + 0.04, imgH + 0.04, {
      fill: C.bg, border: tr.accent ? C.cyan : C.ruleHi, lineWidth: tr.accent ? 1.1 : 0.75,
    });
    s.addImage({ path: tr.img, x, y: 1.64, w: cardW, h: imgH });

    // Minimal corner tag overlaid cleanly on top-left of sculpture frame
    rect(s, x + 0.12, 1.76, 2.08, 0.30, { fill: C.bg, transparency: 18, border: C.ruleHi, lineWidth: 0.6 });
    txt(s, `${tr.num} · ${tr.lvl}`, x + 0.20, 1.77, 1.94, 0.28, 8.5, {
      fontFace: 'Bahnschrift', bold: true, color: tr.accent ? C.cyan : C.white, charSpacing: 0.8, valign: 'mid',
    });

    // Title + line count
    txt(s, tr.title, x, 4.24, cardW, 0.38, 19, { fontFace: 'Bahnschrift', bold: true, color: C.white });
    txt(s, `${tr.lines} lines  ·  ${tr.decl}`, x, 4.64, cardW, 0.26, 9.5, { fontFace: 'Consolas', color: C.cyan });

    // Sleek compact Lean snippet card
    rect(s, x, 4.98, cardW, 0.88, { fill: C.glass, border: C.rule, lineWidth: 0.7 });
    txt(s, tr.code, x + 0.12, 5.04, cardW - 0.24, 0.76, 8.2, {
      fontFace: 'Consolas', color: C.ink, valign: 'mid', lineSpacingMultiple: 1.25,
    });

    // Crisp 3-word takeaway + reader
    txt(s, tr.focus, x, 6.00, cardW, 0.34, 13.5, { fontFace: 'Bahnschrift', bold: true, color: C.white });
    txt(s, tr.who, x, 6.34, cardW, 0.28, 10.5, { color: C.silver });
  });

  s.addNotes(
    'SLIDE 04 — THREE-TIER PROOF LADDER (1:00)\n' +
    '- All three proofs are verbatim Mathlib4 (commit c2eaf80) and <= 9 lines so participants examine conceptual difficulty without reading fatigue.\n' +
    '- Each 3D sculpture is procedurally computed in Three.js from the proof’s actual mathematical structure:\n' +
    '  * Tier 1 (2 lines): Set.compl_union — interlocking obsidian/glass sets s, t inside α with exterior complement points (s ∪ t)ᶜ = sᶜ ∩ tᶜ.\n' +
    '  * Tier 2 (8 lines): intermediate_value_univ₂ — two closed covering sheets {f ≤ g} and {g ≤ f} on a PreconnectedSpace meeting along the glowing seam f(x) = g(x), with zero calculus bisection.\n' +
    '  * Tier 3 (9 lines): isCompact_pi_infinite — infinite product rings ∏ Xᵢ pierced by converging ultrafilter projections and a luminous Classical.choose beam.'
  );
}

// =========================================================================
// SLIDE 05 — QWEN3.5-0.8B FAILED BASELINE (Image 3 "ONE LAST FUNERAL" Fog!)
// =========================================================================
{
  const s = addNoirSlide({
    bgImage: R('three-s05_collapse.jpg'),
    activeKey: 'BASELINE',
    num: 5,
    title: 'Qwen3.5-0.8B ',
    accentTitle: 'disqualified on higher proofs',
    statusPill: 'QUALITATIVE REJECTION',
    accentColor: C.silver,
  });

  // Left: Giant stark 0.8B floating dramatically over the fracturing 3D lattice in storm mist
  txt(s, '0.8B', 0.66, 1.84, 4.10, 1.38, 76, {
    fontFace: 'Bahnschrift', bold: true, color: '18222B',
  });
  txt(s, '0.8B', 0.62, 1.80, 4.10, 1.38, 76, {
    fontFace: 'Bahnschrift', bold: true, color: C.white,
  });
  txt(s, 'Qwen3.5-0.8B', 0.65, 3.24, 4.00, 0.40, 20, { fontFace: 'Bahnschrift', bold: true, color: C.ink });
  txt(s, 'Course brief baseline (p. 3)\nUnfair to the research goal', 0.65, 3.70, 4.00, 0.70, 13, {
    color: C.silver, lineSpacingMultiple: 1.3,
  });

  rect(s, 0.65, 5.76, 3.80, 0.78, { fill: C.glass, transparency: 14, border: C.alert, lineWidth: 0.8 });
  rect(s, 0.65, 5.76, 0.07, 0.78, { fill: C.alert });
  txt(s, 'Qualitative rejection only\nZero fabricated benchmark scores', 0.86, 5.86, 3.46, 0.58, 11.2, {
    italic: true, color: 'E4A49E', lineSpacingMultiple: 1.25,
  });

  // Right: Razor-clean dark telemetry failure strip
  const fails = [
    ['!', 'Tier 1 · Sets', 'Fragile IDs & layout', false],
    ['×', 'Tier 2 · IVT', 'Hallucinated bisection', true],
    ['×', 'Tier 3 · Tychonoff', 'Structural collapse', true],
  ];
  fails.forEach(([sym, tier, msg, isFail], i) => {
    const y = 1.78 + i * 1.10;
    rect(s, 5.20, y, 7.48, 0.90, {
      fill: C.glass, transparency: 14, border: isFail ? C.alert : C.ruleHi, lineWidth: 0.75,
    });
    rect(s, 5.38, y + 0.19, 0.52, 0.52, {
      fill: isFail ? C.alertBg : C.bg, border: isFail ? C.alert : C.silver, lineWidth: 0.9,
    });
    txt(s, sym, 5.38, y + 0.19, 0.52, 0.52, 19, {
      fontFace: 'Bahnschrift', bold: true, color: isFail ? C.alert : C.silver, align: 'center', valign: 'mid',
    });
    txt(s, tier, 6.14, y + 0.22, 2.70, 0.46, 15.5, {
      fontFace: 'Bahnschrift', bold: true, color: C.white, valign: 'mid',
    });
    txt(s, msg, 8.92, y + 0.22, 3.60, 0.46, 14.5, {
      fontFace: 'Bahnschrift', bold: isFail, color: isFail ? C.alert : C.silver, valign: 'mid',
    });
  });

  // Clean pivot into Controlled Comparison Pair
  ruleH(s, 5.20, 5.22, 7.48, C.ruleHi, 0.9);
  txt(s, 'FAIR CONTROLLED COMPARISON  ››', 5.20, 5.38, 7.48, 0.26, 9.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.cyan, charSpacing: 1.3,
  });

  rect(s, 5.20, 5.76, 3.44, 0.80, { fill: C.glass, border: C.silver, lineWidth: 0.9 });
  txt(s, 'GPT-6.1 Terra  ·  medium', 5.20, 5.78, 3.44, 0.76, 14.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.ink, align: 'center', valign: 'mid',
  });

  txt(s, 'vs.', 8.68, 5.78, 0.56, 0.76, 13, {
    fontFace: 'Bahnschrift', bold: true, color: C.muted, align: 'center', valign: 'mid',
  });

  rect(s, 9.28, 5.76, 3.40, 0.80, { fill: C.glassHi, border: C.cyan, lineWidth: 1.1 });
  rect(s, 9.28, 5.76, 0.08, 0.80, { fill: C.cyan });
  txt(s, 'GPT-6.2 Astra  ·  xhigh', 9.34, 5.78, 3.30, 0.76, 14.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.cyanBright, align: 'center', valign: 'mid',
  });

  s.addNotes(
    'SLIDE 05 — QWEN3.5-0.8B FAILED BASELINE (0:55)\n' +
    '- Page 3 of the course brief suggested starting with Qwen3.5-0.8B for laptop prototyping.\n' +
    '- Exploratory tests showed Qwen3.5-0.8B could not reliably preserve formal Lean IDs on Tier 1, ignored Mathlib’s closed-set preconnectedness proof on Tier 2 (hallucinating calculus bisection), and collapsed structurally on Tier 3 Tychonoff ultrafilters.\n' +
    '- Keeping it would make our study unfair to the actual research question — so we document it qualitatively with zero fabricated numbers and compare GPT-6.1 Terra (medium) against GPT-6.2 Astra (xhigh).'
  );
}

// =========================================================================
// SLIDE 06 — BENCHMARK DATA (Image 2 Supercar Radial Dials + Dark Native Charts!)
// =========================================================================
{
  const s = addNoirSlide({
    bgImage: R('three-s07_worlds_bg.jpg'),
    activeKey: 'DATA',
    num: 6,
    title: 'Terra (medium) vs. Astra (xhigh) — ',
    accentTitle: '6 isolated runs',
    statusPill: 'LIVE RUNS/SUMMARY.JSON',
  });

  // Left: 3 bespoke 4x supersampled radial telemetry arc gauges (outer cyan = Astra, inner silver = Terra!)
  const dials = [
    { y: 1.66, img: R('gauge-gate.png'), val: '3/3', lbl: 'Astra 1st-pass gate', sub: 'Terra: 2/3 → 1-repair' },
    { y: 3.36, img: R('gauge-depth.png'), val: '+92%', lbl: 'Astra v1→v2 depth', sub: 'Terra: +10% avg ops' },
    { y: 5.06, img: R('gauge-coverage.png'), val: '100%', lbl: 'Astra Lean coverage', sub: 'Terra: 87.5% Tier 3' },
  ];
  dials.forEach((d) => {
    rect(s, 0.65, d.y, 3.45, 1.50, {
      fill: C.glass, transparency: 16, border: C.rule, lineWidth: 0.75,
    });
    s.addImage({ path: d.img, x: 0.78, y: d.y + 0.11, w: 1.28, h: 1.28 });
    txt(s, d.val, 0.80, d.y + 0.45, 1.24, 0.56, 20, {
      fontFace: 'Bahnschrift', bold: true, color: C.white, align: 'center', valign: 'mid',
    });
    txt(s, d.lbl, 2.18, d.y + 0.34, 1.82, 0.36, 12.5, {
      fontFace: 'Bahnschrift', bold: true, color: C.white,
    });
    txt(s, d.sub, 2.18, d.y + 0.74, 1.82, 0.44, 10.5, { color: C.silver, lineSpacingMultiple: 1.2 });
  });

  // Subtle legend for concentric radial rings
  txt(s, 'Outer arc: Astra (xhigh)  ·  Inner arc: Terra (med)', 0.65, 6.62, 3.60, 0.24, 8.5, {
    fontFace: 'Consolas', color: C.muted,
  });

  // Right: Two sleek dark-mode native editable PowerPoint charts!
  rect(s, 4.30, 1.66, 4.18, 4.90, { fill: C.glass, transparency: 16, border: C.rule, lineWidth: 0.75 });
  s.addChart(
    pptx.ChartType.bar,
    [
      { name: 'Terra v1', labels: ['Tier 1', 'Tier 2', 'Tier 3'], values: [t1Terra.initialOperationCount, t2Terra.initialOperationCount, t3Terra.initialOperationCount] },
      { name: 'Terra v2', labels: ['Tier 1', 'Tier 2', 'Tier 3'], values: [t1Terra.revisedOperationCount, t2Terra.revisedOperationCount, t3Terra.revisedOperationCount] },
      { name: 'Astra v1', labels: ['Tier 1', 'Tier 2', 'Tier 3'], values: [t1Astra.initialOperationCount, t2Astra.initialOperationCount, t3Astra.initialOperationCount] },
      { name: 'Astra v2', labels: ['Tier 1', 'Tier 2', 'Tier 3'], values: [t1Astra.revisedOperationCount, t2Astra.revisedOperationCount, t3Astra.revisedOperationCount] },
    ],
    {
      x: 4.40, y: 1.76, w: 3.98, h: 4.70,
      barDir: 'col',
      barGrouping: 'clustered',
      showTitle: true,
      title: 'Visual Plan Ops (v1 → v2)',
      titleFontFace: 'Bahnschrift', titleFontSize: 13, titleColor: C.white,
      chartColors: [C.barTerra1, C.barTerra2, C.cyanDeep, C.cyan],
      showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0',
      dataLabelFontFace: 'Bahnschrift', dataLabelFontSize: 9.5, dataLabelColor: C.ink,
      showLegend: true, legendPos: 'b', legendFontFace: 'Segoe UI', legendFontSize: 9.5, legendColor: C.silver,
      catAxisLabelFontFace: 'Bahnschrift', catAxisLabelFontSize: 10.5, catAxisLabelColor: C.white,
      valAxisLabelFontFace: 'Segoe UI', valAxisLabelFontSize: 9.5, valAxisLabelColor: C.muted,
      valAxisMaxVal: 30,
      valGridLine: { color: C.rule, size: 0.5 }, catGridLine: { style: 'none' },
      catAxisLineShow: true, valAxisLineShow: false,
    }
  );

  rect(s, 8.64, 1.66, 4.04, 4.90, { fill: C.glass, transparency: 16, border: C.rule, lineWidth: 0.75 });
  s.addChart(
    pptx.ChartType.bar,
    [
      { name: 'Terra (med)', labels: ['Maps', 'Claims', 'Steps', 'Probes'], values: [aggTerra.avgCorrespondenceCount, aggTerra.avgClaimCount, aggTerra.avgStepCount, aggTerra.avgProbeCount] },
      { name: 'Astra (xhigh)', labels: ['Maps', 'Claims', 'Steps', 'Probes'], values: [aggAstra.avgCorrespondenceCount, aggAstra.avgClaimCount, aggAstra.avgStepCount, aggAstra.avgProbeCount] },
    ],
    {
      x: 8.74, y: 1.76, w: 3.84, h: 4.70,
      barDir: 'col',
      barGrouping: 'clustered',
      showTitle: true,
      title: 'Mean Grounding Depth (v2)',
      titleFontFace: 'Bahnschrift', titleFontSize: 13, titleColor: C.white,
      chartColors: [C.barTerra2, C.cyan],
      showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0.0',
      dataLabelFontFace: 'Bahnschrift', dataLabelFontSize: 9.5, dataLabelColor: C.ink,
      showLegend: true, legendPos: 'b', legendFontFace: 'Segoe UI', legendFontSize: 9.5, legendColor: C.silver,
      catAxisLabelFontFace: 'Bahnschrift', catAxisLabelFontSize: 10.5, catAxisLabelColor: C.white,
      valAxisLabelFontFace: 'Segoe UI', valAxisLabelFontSize: 9.5, valAxisLabelColor: C.muted,
      valAxisMaxVal: 10,
      valGridLine: { color: C.rule, size: 0.5 }, catGridLine: { style: 'none' },
      catAxisLineShow: true, valAxisLineShow: false,
    }
  );

  s.addNotes(
    'SLIDE 06 — QUANTITATIVE BENCHMARK RESULTS (1:15)\n' +
    '- Every number comes straight from runs/summary.json across 6 isolated runs.\n' +
    '- The left radial telemetry dials compare Astra (outer cyan ring) directly against Terra (inner silver ring): 3/3 vs 2/3 first-pass validation, +92% vs +10% self-critique operation growth, and 100% vs 87.5% Lean expression coverage on Tychonoff.\n' +
    '- Both charts on the right are live native PowerPoint charts driven directly by runs/summary.json.'
  );
}

// =========================================================================
// SLIDE 07 — QUALITATIVE WORLDS (Breakslide Noir Matrix + Mini Telemetry Bars)
// =========================================================================
{
  const s = addNoirSlide({
    bgImage: R('three-s07_worlds_bg.jpg'),
    activeKey: 'DATA',
    num: 7,
    title: 'Six non-templated worlds — ',
    accentTitle: 'reasoning depth gap',
    statusPill: '6 / 6 UNIQUE WORLDS',
  });

  // Column header bar
  ruleH(s, 0.65, 1.66, 12.03, C.ruleHi, 1.0);
  txt(s, 'TIER', 0.65, 1.78, 2.00, 0.28, 9.5, { fontFace: 'Bahnschrift', bold: true, color: C.silver, charSpacing: 1.4 });
  txt(s, 'GPT-6.1 TERRA (MEDIUM)', 2.84, 1.78, 4.40, 0.28, 9.5, { fontFace: 'Bahnschrift', bold: true, color: C.silver, charSpacing: 1.4 });
  txt(s, 'GPT-6.2 ASTRA (XHIGH)', 7.46, 1.78, 5.22, 0.28, 9.5, { fontFace: 'Bahnschrift', bold: true, color: C.cyan, charSpacing: 1.4 });
  ruleH(s, 0.65, 2.14, 12.03, C.rule, 0.75);

  const rows = [
    {
      y: 2.34, tier: '01 · Sets',
      tW: 'Inspection desk', tSub: '6 probe errors → 1-repair', tErr: true, tOps: t1Terra.revisedOperationCount,
      aW: 'Library catalogue', aSub: '4 truth rows · compl_sup step', aOps: t1Astra.revisedOperationCount,
    },
    {
      y: 3.86, tier: '02 · IVT',
      tW: 'Preconnected park', tSub: 'Familiar metaphor · 16 ops', tErr: false, tOps: t2Terra.revisedOperationCount,
      aW: 'Double-entry register', aSub: '3-page separation · hfg / hgf', aOps: t2Astra.revisedOperationCount,
    },
    {
      y: 5.38, tier: '03 · Tychonoff',
      tW: 'Projection workbench', tSub: '87.5% cov. (missed product set)', tErr: true, tOps: t3Terra.revisedOperationCount,
      aW: 'Two-sided query ledger', aSub: '100% cov. · ∀∃→∃∀ + maximality probe', aOps: t3Astra.revisedOperationCount,
    },
  ];

  rows.forEach((r) => {
    rect(s, 0.65, r.y, 12.03, 1.26, {
      fill: C.glass, transparency: 18, border: C.rule, lineWidth: 0.75,
    });
    rect(s, 7.26, r.y, 0.05, 1.26, { fill: C.cyan });

    txt(s, r.tier, 0.88, r.y + 0.36, 1.80, 0.44, 16, { fontFace: 'Bahnschrift', bold: true, color: C.white, valign: 'mid' });

    // Terra side + subtle telemetry bar
    txt(s, r.tW, 2.84, r.y + 0.16, 4.20, 0.38, 17, { fontFace: 'Bahnschrift', bold: true, color: C.ink });
    txt(s, r.tSub, 2.84, r.y + 0.56, 4.20, 0.30, 11.5, { color: r.tErr ? C.alert : C.silver });
    // Mini horizontal ops meter (scale max 28)
    rect(s, 2.84, r.y + 0.96, 2.80, 0.10, { fill: '16202A' });
    rect(s, 2.84, r.y + 0.96, (r.tOps / 28) * 2.80, 0.10, { fill: C.barTerra2 });
    txt(s, `${r.tOps} ops`, 5.74, r.y + 0.89, 1.00, 0.24, 9.0, { fontFace: 'Consolas', color: C.silver });

    // Astra side + glowing cyan telemetry bar
    txt(s, r.aW, 7.46, r.y + 0.16, 5.00, 0.38, 17, { fontFace: 'Bahnschrift', bold: true, color: C.cyanBright });
    txt(s, r.aSub, 7.46, r.y + 0.56, 5.00, 0.30, 11.5, { color: C.ink });
    rect(s, 7.46, r.y + 0.96, 3.20, 0.10, { fill: '16202A' });
    rect(s, 7.46, r.y + 0.96, (r.aOps / 28) * 3.20, 0.10, { fill: C.cyan });
    txt(s, `${r.aOps} ops`, 10.78, r.y + 0.89, 1.20, 0.24, 9.0, { fontFace: 'Consolas', bold: true, color: C.cyan });
  });

  s.addNotes(
    'SLIDE 07 — QUALITATIVE DEEP-DIVE (1:15)\n' +
    '- Notice first: 6 completely different worlds across 6 runs — proving our open-world contract avoids fixed templates.\n' +
    '- Tier 1: Terra forgot singular proofRef on 6 probe options (caught by gate, fixed by 1-repair). Astra spotted in v2 that a single "neither" case cannot separate AND vs OR, adding all 4 rows and a dedicated compl_sup step.\n' +
    '- Tier 2: Terra leaned on a park metaphor, whereas Astra invented a 3-page Double-Entry Field Register explicitly proving why disjoint closed covers separate X before applying le_antisymm.\n' +
    '- Tier 3: Terra missed expr_product_set (87.5%); Astra hit 100% and explicitly linked inverse-image complement preservation to ultrafilter maximality plus the ∀∃→∃∀ quantifier jump at choose.'
  );
}

// =========================================================================
// SLIDE 08 — FORMAL 2-PAGE PAPER SHOWCASE (MUSEUM DARK-ROOM WHITE ON BLACK!)
// =========================================================================
{
  const s = addNoirSlide({
    bgImage: R('three-s07_worlds_bg.jpg'),
    activeKey: 'PAPERS',
    num: 8,
    title: 'Lean 4 code → ',
    accentTitle: 'monochrome 2-page LaTeX PDFs',
    statusPill: '6 / 6 VERIFIED ≤ 2 PP',
  });

  // Left: Minimal high-contrast architectural equation panel
  rect(s, 0.65, 1.62, 3.74, 5.04, {
    fill: C.glass, transparency: 16, border: C.rule, lineWidth: 0.75,
  });
  cornerBracket(s, 0.65, 1.62, 0.24, C.cyan, 1.2);

  txt(s, '9 lines', 0.92, 1.84, 3.20, 0.66, 36, { fontFace: 'Bahnschrift', bold: true, color: C.white });
  txt(s, 'Mathlib4 Lean 4 source', 0.92, 2.50, 3.20, 0.28, 10.5, { fontFace: 'Consolas', color: C.silver });

  arrowV(s, 1.50, 2.90, 3.46, C.cyan, 2.0);

  txt(s, '2 pp', 0.92, 3.56, 3.20, 0.96, 54, { fontFace: 'Bahnschrift', bold: true, color: C.cyanBright });
  txt(s, '6 / 6 PDFs verified ≤ 2 pp', 0.92, 4.54, 3.20, 0.32, 12.5, { fontFace: 'Bahnschrift', bold: true, color: C.white });

  ruleH(s, 0.92, 4.98, 3.16, C.ruleHi, 0.75);
  txt(s, 'Computer Modern · KaTeX\nTheorem · Proof · Remarks\nBooktabs Lean alignment\nPure black-and-white print', 0.92, 5.14, 3.20, 1.38, 11.5, {
    color: C.silver, lineSpacingMultiple: 1.40,
  });

  // Right: Exact-proportion darkroom-framed 2-page monochrome Tychonoff spread (ratio 0.7280!)
  // h = 5.14 -> w = 5.14 * 0.7280 = 3.742"
  const cardH = 5.14;
  const cardW = 3.74;
  s.addImage({ path: R('paper-darkroom-p1.png'), x: 4.80, y: 1.52, w: cardW, h: cardH });
  s.addImage({ path: R('paper-darkroom-p2.png'), x: 8.86, y: 1.52, w: cardW, h: cardH });

  txt(s, 'PAGE 1  ·  THEOREM, LEMMA & PROOF', 4.80, 6.64, cardW, 0.24, 9.0, {
    fontFace: 'Bahnschrift', color: C.silver, align: 'center', charSpacing: 1.0,
  });
  txt(s, 'PAGE 2  ·  REMARKS, LEAN TABLE & REFS', 8.86, 6.64, cardW, 0.24, 9.0, {
    fontFace: 'Bahnschrift', color: C.silver, align: 'center', charSpacing: 1.0,
  });

  s.addNotes(
    'SLIDE 08 — FROM LEAN CODE TO FORMAL 2-PAGE PAPERS (1:00)\n' +
    '- Let the actual rendered pages shine against the dark obsidian canvas! Both GPT-6.1 Terra (medium) and GPT-6.2 Astra (xhigh) generated dedicated formal mathematical manuscripts for all 3 tiers.\n' +
    '- Our typesetter compiles them offline via KaTeX Computer Modern into pure black-and-white A4 PDFs — strictly verified <= 2 pages via PyMuPDF across all 6 runs.\n' +
    '- Notice the genuine academic math structure: Abstract, Preliminaries, italicized Theorem 1 & Lemma 1, continuous prose Proof with displayed equations and tombstone, formal counterexample Remarks (indiscrete topology, partial order on R^2, box topology on R^N), booktabs Lean alignment, and numbered references.'
  );
}

// =========================================================================
// SLIDE 09 — HUMAN STUDY PROTOCOL (Dark Glass Steps + Rubric Bar + 1-5 Dial)
// =========================================================================
{
  const s = addNoirSlide({
    bgImage: R('three-s07_worlds_bg.jpg'),
    activeKey: 'STUDY',
    num: 9,
    title: 'Blinded evaluation: ',
    accentTitle: 'understanding ≠ preference',
    statusPill: 'READY · PILOT PENDING',
  });

  // Top horizontal 3-stage dark-glass workflow
  const steps = [
    ['01', 'Consent', 'Opt-in · zero PII', false],
    ['02', '3 Compact Proofs', 'Blinded arms A / B / C', true],
    ['03', 'Timed Export', 'Anonymized JSON', false],
  ];
  steps.forEach(([n, t, sub, hi], i) => {
    const x = 0.65 + i * 4.24;
    rect(s, x, 1.72, 3.55, 1.18, {
      fill: hi ? C.glassHi : C.glass, transparency: 14, border: hi ? C.cyan : C.ruleHi, lineWidth: hi ? 1.1 : 0.75,
    });
    if (hi) rect(s, x, 1.72, 3.55, 0.05, { fill: C.cyan });
    txt(s, n, x + 0.18, 1.88, 0.72, 0.86, 26, {
      fontFace: 'Bahnschrift', bold: true, color: hi ? C.cyanBright : C.silver, valign: 'mid',
    });
    txt(s, t, x + 0.96, 1.94, 2.45, 0.36, 15.5, {
      fontFace: 'Bahnschrift', bold: true, color: C.white,
    });
    txt(s, sub, x + 0.96, 2.34, 2.45, 0.34, 11.5, { color: C.silver });
    if (i < 2) arrowH(s, x + 3.66, 2.31, x + 4.14, C.cyan, 1.5);
  });

  ruleH(s, 0.65, 3.30, 12.03, C.rule, 0.85);

  // Bottom left: Segmented 0–6 Objective Rubric Bar
  txt(s, 'OBJECTIVE RUBRIC (BLIND-SCORED)', 0.65, 3.52, 6.40, 0.26, 9.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.cyan, charSpacing: 1.3,
  });

  const segs = [
    { x: 0.65, fill: '143945', bar: C.cyanBright, ptsCol: C.cyanBright, t: 'Assumptions', pts: '0–2' },
    { x: 2.86, fill: '122B36', bar: C.cyan, ptsCol: C.white, t: 'Key Inference', pts: '0–2' },
    { x: 5.07, fill: '141E28', bar: C.silver, ptsCol: C.ink, t: 'Transfer', pts: '0–2' },
  ];
  segs.forEach((sg) => {
    rect(s, sg.x, 3.96, 2.12, 1.24, { fill: sg.fill, border: C.ruleHi, lineWidth: 0.75 });
    rect(s, sg.x, 3.96, 2.12, 0.06, { fill: sg.bar });
    txt(s, sg.pts, sg.x, 4.14, 2.12, 0.44, 24, { fontFace: 'Bahnschrift', bold: true, color: sg.ptsCol, align: 'center' });
    txt(s, sg.t, sg.x, 4.64, 2.12, 0.36, 12.5, { fontFace: 'Bahnschrift', bold: true, color: C.white, align: 'center' });
  });
  txt(s, 'Total 0–6 per proof  ·  e.g., box topology breaks nhds_pi', 0.65, 5.40, 6.60, 0.32, 11.5, { color: C.silver });

  // Center crisp stark ≠ symbol
  txt(s, '≠', 7.36, 4.02, 0.96, 1.14, 54, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, align: 'center', valign: 'mid',
  });

  // Bottom right: Bespoke 4x supersampled radial 1–5 segmented dial!
  txt(s, 'SEPARATE OBSERVATIONS', 8.54, 3.52, 4.14, 0.26, 9.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.silver, charSpacing: 1.3,
  });
  rect(s, 8.54, 3.96, 4.14, 1.56, { fill: C.glass, transparency: 16, border: C.rule, lineWidth: 0.75 });
  s.addImage({ path: R('gauge-subjective-1to5.png'), x: 8.70, y: 4.08, w: 1.32, h: 1.32 });
  txt(s, '1–5', 8.70, 4.46, 1.32, 0.54, 22, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, align: 'center', valign: 'mid',
  });
  txt(s, 'Confidence & Clarity', 10.18, 4.24, 2.36, 0.36, 13.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.white,
  });
  txt(s, 'Tests illusion of\nunderstanding', 10.18, 4.64, 2.36, 0.64, 11.5, {
    color: C.silver, lineSpacingMultiple: 1.25,
  });

  txt(s, 'Status: Ready in studio · pilot recruitment pending (zero fabricated learner scores)', 0.65, 6.26, 12.03, 0.30, 11.0, {
    italic: true, color: C.alert,
  });

  s.addNotes(
    'SLIDE 09 — HUMAN STUDY PROTOCOL (0:55)\n' +
    '- The built-in Human Study tab enforces explicit consent (API returns HTTP 400 without it) and counterbalances each participant blindly across Reviewed Text, Terra, and Astra.\n' +
    '- Objective understanding is scored blind 0–6 (Assumptions 0–2, Key Inference 0–2, Transfer 0–2 — e.g., asking what breaks in Tychonoff under the box topology).\n' +
    '- Confidence and clarity (1–5) stay strictly separate so we detect persuasive-but-shallow outputs. Recruitment runs next week; no learner scores are claimed yet.'
  );
}

// =========================================================================
// SLIDE 10 — ROADMAP & HONEST BOUNDARIES (3D Topographic Horizon + Timeline!)
// =========================================================================
{
  const s = addNoirSlide({
    bgImage: R('three-s10_horizon.jpg'),
    activeKey: 'ROADMAP',
    num: 10,
    title: 'Two weeks to December 23 — ',
    accentTitle: 'honest boundaries',
    statusPill: 'DEC 7 → DEC 23',
  });

  // Top illuminated timeline rail floating cleanly above the 3D topographic mathematical ridge
  txt(s, 'DELIVERY TIMELINE', 0.65, 1.64, 5.0, 0.26, 9.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.cyan, charSpacing: 1.4,
  });
  ruleH(s, 0.90, 2.34, 11.45, C.cyan, 1.4);

  const stops = [
    ['Dec 7', 'Slides (30%)', true],
    ['Dec 9/11', 'Live Demo', false],
    ['Dec 12–18', 'Human Pilot', false],
    ['Dec 19–22', 'Paper Audit', false],
    ['Dec 23', 'Report (50%)', true],
  ];
  stops.forEach(([dt, lbl, hi], i) => {
    const cx = 1.25 + i * 2.68;
    if (hi) dot(s, cx, 2.34, 0.36, C.cyanDeep, C.cyan, 0.8);
    dot(s, cx, 2.34, hi ? 0.20 : 0.16, hi ? C.cyanBright : C.bg, C.white, 1.4);
    txt(s, dt, cx - 0.95, 2.66, 1.90, 0.34, 15.0, {
      fontFace: 'Bahnschrift', bold: true, color: hi ? C.cyanBright : C.white, align: 'center',
    });
    txt(s, lbl, cx - 1.05, 3.02, 2.10, 0.32, 11.5, { bold: true, color: C.ink, align: 'center' });
  });

  // Bottom 4 honest limitation pillars sitting cleanly over pure deep obsidian
  ruleH(s, 0.65, 4.14, 12.03, C.rule, 0.85);
  txt(s, 'KEY LIMITATIONS', 0.65, 4.32, 5.0, 0.26, 9.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.silver, charSpacing: 1.4,
  });

  const lims = [
    ['Cached Lean', 'Pinned commit c2eaf80\nNo local InfoTree yet'],
    ['Gate ≠ Prose', 'Structural check only\nExpert review required'],
    ['Local Search', 'Bounded v1 → v2 loop\nNot a global optimum'],
    ['0.8B Floor', 'Small models collapse\nPilot n pending'],
  ];
  lims.forEach(([head, sub], i) => {
    const x = 0.65 + i * 3.06;
    rect(s, x, 4.76, 2.85, 1.82, { fill: C.glass, transparency: 20, border: C.rule, lineWidth: 0.7 });
    rect(s, x, 4.76, 0.56, 0.04, { fill: C.cyan });
    txt(s, head, x + 0.18, 4.94, 2.50, 0.38, 16, { fontFace: 'Bahnschrift', bold: true, color: C.white });
    txt(s, sub, x + 0.18, 5.40, 2.50, 0.88, 11.5, { color: C.silver, lineSpacingMultiple: 1.38 });
  });

  s.addNotes(
    'SLIDE 10 — LIMITATIONS & ROADMAP (0:55)\n' +
    '- Walk across the timeline: Dec 7 slides submitted, Dec 9/11 live demo, Dec 12–18 consenting pilot (6–12 readers) & blind scoring, Dec 19–22 final report & reproducibility audit, Dec 23 23:59 submission.\n' +
    '- State the 4 honest limitations clearly: pinned Mathlib4 cache rather than live local Lean 4 InfoTree; structural validation does not certify prose; bounded revision cannot certify a global optimum; 0.8B local models hit a capacity floor and human pilot runs next week.\n' +
    '- Mention future work verbally: live ProofWidgets4 exporter, implementing logged ToolRequests, and tangible physical proof pieces.'
  );
}

// =========================================================================
// SLIDE 11 — SOURCES & AI DISCLOSURE (Image 3 Iconic Atmospheric Finale!)
// =========================================================================
{
  const s = addNoirSlide({
    bgImage: R('three-s11_closing.jpg'),
    activeKey: 'SOURCES',
    num: 11,
    title: 'References & ',
    accentTitle: 'Generative AI disclosure',
    statusPill: 'LIVE STUDIO · :8000',
  });

  // Left smoked-glass panel: 10 compact clickable references (leaves lower horizon monolith unobstructed!)
  rect(s, 0.65, 1.62, 5.76, 3.82, {
    fill: C.glass, transparency: 16, border: C.ruleHi, lineWidth: 0.75,
  });
  txt(s, 'REFERENCES', 0.88, 1.78, 5.20, 0.26, 9.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.cyan, charSpacing: 1.4,
  });

  const refs = [
    ['[01] Shneiderman (2007)', REFS.shneiderman],
    ['[02] Nakakoji (2006)', REFS.nakakoji],
    ['[03] Gentner (1983)', REFS.gentner],
    ['[04] Ainsworth (2006)', REFS.ainsworth],
    ['[05] ProTeGi (2023)', REFS.protegi],
    ['[06] TextGrad (2025)', REFS.textgrad],
    ['[07] Paperproof', REFS.paperproof],
    ['[08] ProofWidgets4', REFS.proofwidgets],
    ['[09] LeanTutor (2025)', REFS.leantutor],
    ['[10] Mathlib4 c2eaf80', REFS.mathlib],
  ];
  refs.forEach(([label, url], i) => {
    const col = i < 5 ? 0 : 1;
    const row = i % 5;
    txt(s, label, 0.88 + col * 2.74, 2.20 + row * 0.60, 2.62, 0.38, 11.5, {
      color: C.cyanBright,
      hyperlink: { url },
    });
  });

  // Right smoked-glass panel: Transparent 3-row Generative AI Disclosure
  rect(s, 6.66, 1.62, 6.02, 3.82, {
    fill: C.glass, transparency: 16, border: C.ruleHi, lineWidth: 0.75,
  });
  txt(s, 'GENERATIVE AI ROLES', 6.90, 1.78, 5.50, 0.26, 9.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, charSpacing: 1.4,
  });

  const roles = [
    ['Subject Models', 'GPT-6.2 Astra (xhigh) · GPT-6.1 Terra (medium)\n6 isolated visual runs + 6 formal papers'],
    ['Failed Baseline', 'Qwen3.5-0.8B (course brief p. 3)\nDisqualified qualitatively · zero fake scores'],
    ['Dev, 3D & Slides', 'Gemini 4 Neon · Codex (Oct proposal)\nStudio, PDF engine, Three.js 3D & slide code'],
  ];
  roles.forEach(([role, detail], i) => {
    const y = 2.18 + i * 1.02;
    ruleH(s, 6.90, y, 5.54, C.rule, 0.7);
    txt(s, role, 6.90, y + 0.14, 1.68, 0.36, 12.0, { fontFace: 'Bahnschrift', bold: true, color: C.cyan });
    txt(s, detail, 8.68, y + 0.12, 3.76, 0.78, 11.0, { color: C.ink, lineSpacingMultiple: 1.24 });
  });

  // Clean bottom floating integrity & live demo strip above the glowing ocean horizon
  rect(s, 0.65, 5.74, 12.03, 0.56, {
    fill: C.bg, transparency: 26, border: C.ruleHi, lineWidth: 0.75,
  });
  rect(s, 0.65, 5.74, 0.08, 0.56, { fill: C.cyan });
  txt(s, 'Verbatim Mathlib4 c2eaf80  ·  Real runs/summary.json  ·  Zero fabricated study data', 0.90, 5.86, 8.10, 0.32, 10.5, {
    fontFace: 'Bahnschrift', color: C.silver, valign: 'mid',
  });
  txt(s, 'LIVE DEMO  ▸  http://127.0.0.1:8000', 9.10, 5.86, 3.40, 0.32, 10.5, {
    fontFace: 'Consolas', bold: true, color: C.cyanBright, align: 'right', valign: 'mid',
  });

  s.addNotes(
    'SLIDE 11 — SOURCES & AI DISCLOSURE\n' +
    '- Full clickable citations on the left; transparent course-required Generative AI declaration on the right (including the custom Three.js WebGL 3D math renders & Python telemetry visuals).\n' +
    '- Invite questions and switch live to http://127.0.0.1:8000 to show the formal 2-page PDFs, interactive SVG studio, and live validator rejection test!'
  );
}

const outPath = path.join(__dirname, 'proof-explanation-studio-demo-results.pptx');
pptx.writeFile({ fileName: outPath }).then(() => {
  console.log('Wrote Noir Atmospheric 3D Mathematical deck:', outPath);
});
