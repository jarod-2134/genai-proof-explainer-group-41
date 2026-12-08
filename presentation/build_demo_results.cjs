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
const TOTAL_SLIDES = 10;

const pptx = new pptxgen();
pptx.layout = 'LAYOUT_WIDE'; // 13.333" x 7.5"
pptx.title = 'Proof Explanation Studio — LLM Grounding Demo & Results';
pptx.author = '4036GENAIY Research Project Team';
pptx.subject = 'LLM-Themed Functional Demo & Results Deck · Alabaster, Obsidian & Deep Lacquer Crimson';
pptx.lang = 'en-GB';
pptx.theme = { headFontFace: 'Bahnschrift', bodyFontFace: 'Segoe UI', lang: 'en-GB' };

const S = pptx.ShapeType;

// Preserved Alabaster + Obsidian + Deep Lacquer Crimson Palette (6-digit hex, no '#')
const C = {
  alabaster: 'EFEFED',
  white: 'FFFFFF',
  stone: 'E2E0DC',
  ruleLight: 'D0CECA',
  obsidian: '0E0D0F',
  ink: '242226',
  mutedLight: '5E5A5F',
  darkSurface: '161114',
  darkCode: '120E10',
  darkRule: '3D1E22',
  crimson: '8C161B',
  crimsonDark: '5B0D11',
  crimsonBright: 'C4252B',
  crimsonSoft: 'E89EA2',
  crimsonPale: 'F4DFE0',
  barTerra1: 'C8C5C1',
  barTerra2: '6E6B70',
  barAstra1: 'BC6E72',
  barAstra2: '9E181E',
  silverDark: 'B6AEB0',
};

const REFS = {
  mathlib: 'https://github.com/leanprover-community/mathlib4/tree/c2eaf807294d861704d89fbb9b72dba704741f0a',
  paperproof: 'https://github.com/Paper-Proof/paperproof',
  proofwidgets: 'https://github.com/leanprover-community/ProofWidgets4',
  leantutor: 'https://arxiv.org/abs/2506.08321',
  katex: 'https://katex.org/',
  threejs: 'https://threejs.org/',
};

const NAV_ITEMS = [
  { key: 'COVER', label: 'OVERVIEW' },
  { key: 'PIPELINE', label: 'LLM LOOP' },
  { key: 'LADDER', label: 'CORPUS' },
  { key: 'BASELINE', label: '0.8B HIJACK' },
  { key: 'DATA', label: 'CRITIQUE' },
  { key: 'OUTPUTS', label: 'OUTPUT DIFF' },
  { key: 'PAPERS', label: '2-PP PDFS' },
  { key: 'GATE', label: 'SAFETY GATE' },
  { key: 'STUDY', label: 'STUDY PLAN' },
  { key: 'SOURCES', label: 'DISCLOSURE' },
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
    lineSpacingMultiple: opts.lineSpacingMultiple || 1.14,
    paraSpaceAfter: opts.paraSpaceAfter !== undefined ? opts.paraSpaceAfter : 0,
    hyperlink: opts.hyperlink,
  });
}

function ruleH(slide, x, y, w, color = C.ruleLight, width = 0.85) {
  slide.addShape(S.line, { x, y, w, h: 0, line: { color, width } });
}

function ruleV(slide, x, y, h, color = C.ruleLight, width = 0.85) {
  slide.addShape(S.line, { x, y, w: 0, h, line: { color, width } });
}

function arrowH(slide, x1, y, x2, color = C.crimson, width = 1.6) {
  slide.addShape(S.line, {
    x: x1, y, w: Math.max(0.05, x2 - x1), h: 0,
    line: { color, width, endArrowType: 'triangle' },
  });
}

function arrowV(slide, x, y1, y2, color = C.white, width = 1.7) {
  slide.addShape(S.line, {
    x, y: y1, w: 0, h: Math.max(0.05, y2 - y1),
    line: { color, width, endArrowType: 'triangle' },
  });
}

function box(slide, x, y, w, h, opts = {}) {
  const shapeType = opts.chamfer === 'diag'
    ? S.snip2DiagRect
    : opts.chamfer === 'one'
      ? S.snip1Rect
      : S.rect;
  const fillColor = opts.fill || C.white;
  const fillObj = opts.transparency !== undefined
    ? { color: fillColor, transparency: opts.transparency }
    : { color: fillColor };
  const lineObj = opts.border
    ? { color: opts.border, width: opts.lineWidth || 0.8 }
    : { color: fillColor, width: 0 };
  slide.addShape(shapeType, { x, y, w, h, fill: fillObj, line: lineObj });
}

function dot(slide, cx, cy, d, fill = C.crimson, border = null, lw = 1.0) {
  slide.addShape(S.ellipse, {
    x: cx - d / 2, y: cy - d / 2, w: d, h: d,
    fill: { color: fill },
    line: border ? { color: border, width: lw } : { color: fill, width: 0 },
  });
}

function addChrome(slide, { activeKey, num, statusPill = 'MATHLIB4 · C2EAF80', dark = false }) {
  const accentEdge = dark ? C.crimsonBright : C.crimson;
  const activeTxt = dark ? C.white : C.obsidian;
  const inactiveTxt = dark ? '8E797C' : '8B868B';
  const pillFill = C.obsidian;
  const pillBorder = dark ? C.darkRule : C.obsidian;
  const footerBg = dark ? C.obsidian : C.white;
  const footerBorder = dark ? C.darkRule : C.ruleLight;
  const footerTxt = dark ? C.silverDark : C.mutedLight;

  // Flush top-left crimson edge tab
  box(slide, 0, 0.28, 0.14, 0.54, { fill: accentEdge });

  // Top horizontal navigation rail (10 items cleanly clearing status pill at x = 10.62)
  let nx = 0.65;
  NAV_ITEMS.forEach((item) => {
    const isAct = item.key === activeKey;
    const itemW = item.label.length * 0.068 + 0.16;
    if (isAct) {
      box(slide, nx - 0.04, 0.36, itemW + 0.04, 0.30, {
        fill: dark ? C.white : C.crimson, chamfer: 'diag',
      });
    }
    txt(slide, item.label, nx, 0.40, itemW, 0.22, 7.1, {
      fontFace: 'Bahnschrift',
      bold: true,
      color: isAct ? (dark ? C.obsidian : C.white) : inactiveTxt,
      charSpacing: 0.6,
      valign: 'mid',
    });
    nx += itemW + 0.032;
  });

  // Top-right chamfered status pill
  box(slide, 10.62, 0.36, 2.06, 0.32, {
    fill: pillFill, border: pillBorder, lineWidth: 0.75, chamfer: 'diag',
  });
  dot(slide, 10.80, 0.52, 0.075, C.crimsonBright);
  txt(slide, statusPill, 10.92, 0.40, 1.68, 0.24, 7.8, {
    fontFace: 'Consolas', color: C.white, valign: 'mid',
  });

  // Bottom-left course badge
  box(slide, 0.65, 6.96, 2.46, 0.30, {
    fill: footerBg, border: footerBorder, lineWidth: 0.7, chamfer: 'one',
  });
  box(slide, 0.65, 6.96, 0.08, 0.30, { fill: accentEdge });
  txt(slide, '4036GENAIY · LEIDEN UNIV.', 0.84, 6.99, 2.20, 0.24, 8.0, {
    fontFace: 'Bahnschrift', bold: true, color: footerTxt, charSpacing: 0.8, valign: 'mid',
  });

  // Bottom-center 4-phase dots
  const phase = num <= 3 ? 0 : num <= 6 ? 1 : num <= 8 ? 2 : 3;
  for (let d = 0; d < 4; d++) {
    dot(slide, 6.38 + d * 0.19, 7.11, d === phase ? 0.085 : 0.055, d === phase ? accentEdge : inactiveTxt);
  }

  // Bottom-right slide index + crimson edge anchor
  txt(slide, `${String(num).padStart(2, '0')} / ${String(TOTAL_SLIDES).padStart(2, '0')}`, 11.42, 6.98, 1.04, 0.26, 9.5, {
    fontFace: 'Bahnschrift', bold: true, color: activeTxt, align: 'right', charSpacing: 1.0,
  });
  box(slide, 12.64, 6.76, 0.16, 0.74, { fill: accentEdge });
}

function addSlideShell(opts) {
  const { bgImage, dark = false, activeKey, num, title, accentTitle, statusPill } = opts;
  const slide = pptx.addSlide();
  slide.background = { color: dark ? C.obsidian : C.alabaster };
  if (bgImage) {
    slide.addImage({ path: bgImage, x: 0, y: 0, w: 13.333, h: 7.5 });
  }
  addChrome(slide, { activeKey, num, statusPill, dark });

  const mainCol = dark ? C.white : C.obsidian;
  const accCol = dark ? C.crimsonSoft : C.crimson;
  if (accentTitle) {
    slide.addText(
      [
        { text: title, options: { fontFace: 'Bahnschrift', fontSize: 22.5, bold: true, color: mainCol } },
        { text: accentTitle, options: { fontFace: 'Bahnschrift', fontSize: 22.5, bold: true, color: accCol } },
      ],
      { x: 0.65, y: 0.80, w: 12.03, h: 0.44, margin: 0, valign: 'mid' }
    );
  } else {
    txt(slide, title, 0.65, 0.80, 12.03, 0.44, 22.5, {
      fontFace: 'Bahnschrift', bold: true, color: mainCol, valign: 'mid',
    });
  }
  return slide;
}

// =========================================================================
// SLIDE 01 — COVER: FUNCTIONAL 3D LLM TOKEN -> ATTENTION -> GATE -> PDF HERO
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.alabaster };

  // Right-side functional 3D LLM architecture visual (exact 1600x1400 ratio = 1.14286 -> 6.72" x 5.88")
  const pX = 5.96, pY = 0.88, pW = 6.72, pH = 5.88;
  box(s, pX - 0.05, pY - 0.05, pW + 0.10, pH + 0.10, { fill: C.crimsonDark });
  box(s, pX - 0.05, pY - 0.05, 1.80, 0.06, { fill: C.crimsonBright });
  s.addImage({ path: R('three-llm_cover_pipeline.jpg'), x: pX, y: pY, w: pW, h: pH });

  // Clean bottom legend integrated neatly inside the bottom dark band of the 3D viewport (zero overlap!)
  box(s, pX + 0.22, pY + pH - 0.48, pW - 0.44, 0.34, {
    fill: C.obsidian, transparency: 16, border: C.darkRule, lineWidth: 0.7, chamfer: 'one',
  });
  txt(s, 'LEAN 4 TOKENS    ›    LLM SELF-ATTENTION (XHIGH)    ›    VALIDATOR GATE    ›    ≤ 2 PP PDF', pX + 0.30, pY + pH - 0.47, pW - 0.60, 0.32, 7.6, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimsonSoft, align: 'center', valign: 'mid', charSpacing: 0.7,
  });

  addChrome(s, { activeKey: 'COVER', num: 1, statusPill: 'DEC 7 · DEMO & RESULTS', dark: false });

  // Left: Crisp condensed obsidian hero stack
  txt(s, 'PROOF', 0.65, 1.32, 5.05, 0.98, 52, {
    fontFace: 'Bahnschrift', bold: true, color: C.obsidian, charSpacing: 1.1,
  });
  txt(s, 'EXPLANATION', 0.65, 2.22, 5.10, 0.78, 38, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimson, charSpacing: 0.8,
  });
  txt(s, 'STUDIO', 0.65, 2.94, 5.05, 0.98, 52, {
    fontFace: 'Bahnschrift', bold: true, color: C.obsidian, charSpacing: 1.1,
  });

  ruleH(s, 0.65, 4.02, 4.65, C.crimson, 1.4);
  txt(s, 'LLM-grounded Lean 4 proof explanation\n3 Mathlib4 tiers · 6 model runs · 6 verified ≤ 2 pp PDFs', 0.65, 4.18, 4.95, 0.56, 10.6, {
    color: C.ink, lineSpacingMultiple: 1.32,
  });

  box(s, 0.65, 4.98, 2.46, 0.42, { fill: C.crimson, chamfer: 'diag' });
  txt(s, 'TERRA (MED) vs. ASTRA (XHIGH)', 0.65, 4.98, 2.46, 0.42, 8.4, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, align: 'center', valign: 'mid', charSpacing: 0.5,
  });
  box(s, 3.24, 4.98, 2.06, 0.42, { fill: C.obsidian, chamfer: 'diag' });
  txt(s, '7 / 7 TESTS · 6 / 6 PDFS', 3.24, 4.98, 2.06, 0.42, 8.4, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, align: 'center', valign: 'mid', charSpacing: 0.5,
  });

  s.addNotes(
    'SLIDE 01 — OPENING (0:35)\n' +
    '- The right 3D diagram is not decoration: it summarizes our entire LLM architecture — verbatim Lean 4 tokens enter an LLM Propose-Assess-Revise reasoning engine, pass through a deterministic JSON validator gate, and emerge as both an interactive SVG world and a verified <= 2-page monochrome LaTeX PDF.\n' +
    '- Picking up directly from our October 26 proposal, we report what we built, where a 0.8B model failed, how medium vs. extra-high reasoning compared across 6 isolated runs, and our safety-gate boundaries.'
  );
}

// =========================================================================
// SLIDE 02 — REBUILT: HOW THE LLM PIPELINE GROUNDS EVERY TOKEN (USE + SHOW!)
// Replaces the cluttered full-page browser dump + 4-card soup with:
//   Top: 4-Stage LLM Pipeline Rail
//   Bottom: Zoomed Real Lean/ProofRecord Spotlight -> ID-Binding Bridge -> Zoomed Real Output Stage!
// =========================================================================
{
  const s = addSlideShell({
    bgImage: R('three-llm_dark_grid.jpg'),
    dark: true,
    activeKey: 'PIPELINE',
    num: 2,
    title: 'How the LLM pipeline ',
    accentTitle: 'grounds every token',
    statusPill: '7 / 7 TESTS PASSING',
  });

  // Top: Clean 4-stage horizontal LLM loop (thin hairline rails, ZERO bulky white boxes!)
  const stages = [
    ['01', 'PINNED LEAN TOKENS', 'SHA-256 Mathlib4 c2eaf80'],
    ['02', 'LLM CRITIQUE LOOP', 'Propose → Assess → Revise'],
    ['03', 'DETERMINISTIC GATE', 'Blocks bad IDs · 1-step repair'],
    ['04', 'DUAL OUTPUTS', 'Declarative SVG + ≤ 2 pp PDF'],
  ];
  stages.forEach(([num, head, sub], i) => {
    const sx = 0.65 + i * 3.09;
    const sw = 2.74;
    box(s, sx, 1.38, sw, 0.78, { fill: C.darkSurface, transparency: 12, border: i === 2 ? C.crimsonBright : C.darkRule, lineWidth: 0.8 });
    box(s, sx, 1.38, sw, 0.045, { fill: i === 1 || i === 2 ? C.crimsonBright : C.silverDark });
    txt(s, `${num} · ${head}`, sx + 0.14, 1.48, sw - 0.24, 0.24, 8.8, {
      fontFace: 'Bahnschrift', bold: true, color: i === 1 || i === 2 ? C.crimsonSoft : C.white, charSpacing: 0.7,
    });
    txt(s, sub, sx + 0.14, 1.78, sw - 0.24, 0.28, 9.2, { color: C.silverDark });
    if (i < 3) arrowH(s, sx + sw + 0.06, 1.77, sx + 3.09 - 0.06, C.crimsonBright, 1.5);
  });

  // Bottom: TWO ZOOMED, ULTRA-LEGIBLE REAL STUDIO SPOTLIGHTS CONNECTED BY A LIVE TOKEN-BINDING BRIDGE
  // Left Spotlight: zoom-lean-grounding.png (1128x1110 ratio 1.0162 -> 4.10" x 4.035")
  const lX = 0.65, lY = 2.66, lW = 4.10, lH = 4.035;
  txt(s, 'REAL INPUT · LEAN 4 SOURCE + PROOFRECORD IDS', lX, 2.38, lW, 0.24, 8.2, {
    fontFace: 'Bahnschrift', bold: true, color: C.silverDark, charSpacing: 0.9,
  });
  box(s, lX - 0.04, lY - 0.04, lW + 0.08, lH + 0.08, { fill: C.obsidian, border: C.darkRule, lineWidth: 0.85 });
  s.addImage({ path: R('zoom-lean-grounding.png'), x: lX, y: lY, w: lW, h: lH });

  // Center Functional LLM Grounding Bridge (x = 4.92..7.18, literally traces IDs from Left to Right!)
  const bX = 4.96, bW = 2.22;
  arrowH(s, bX, 3.30, bX + bW, C.crimsonBright, 2.0);
  txt(s, '100% ID-BOUND', bX, 2.98, bW, 0.26, 9.2, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimsonSoft, align: 'center', charSpacing: 1.0,
  });

  const bindings = [
    ['expr_lhs', '(s ∪ t)ᶜ'],
    ['ev_2_compl_sup', 'Lemma 1'],
    ['proofHash', 'SHA-256 ✓'],
  ];
  bindings.forEach(([id, target], i) => {
    const by = 3.68 + i * 0.68;
    box(s, bX, by, bW, 0.52, { fill: C.darkSurface, border: C.darkRule, lineWidth: 0.75 });
    box(s, bX, by, 0.06, 0.52, { fill: C.crimsonBright });
    txt(s, id, bX + 0.14, by + 0.06, 1.98, 0.20, 8.2, { fontFace: 'Consolas', bold: true, color: C.white });
    txt(s, `→ ${target}`, bX + 0.14, by + 0.27, 1.98, 0.20, 8.2, { fontFace: 'Consolas', color: C.crimsonSoft });
  });

  txt(s, 'Pure Python stdlib server\nOffline KaTeX · no eval()', bX, 5.96, bW, 0.54, 8.4, {
    color: C.silverDark, align: 'center', lineSpacingMultiple: 1.3,
  });

  // Right Spotlight: zoom-paper-stage.png (1752x1330 ratio 1.3173 -> 5.32" x 4.038")
  const rW = 5.32, rH = 4.038, rX = 7.36, rY = 2.66;
  txt(s, 'REAL OUTPUT · MODEL SWITCHER + COMPILED 2-PP PAPER', rX, 2.38, rW, 0.24, 8.2, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimsonSoft, charSpacing: 0.9,
  });
  box(s, rX - 0.04, rY - 0.04, rW + 0.08, rH + 0.08, { fill: C.obsidian, border: C.crimsonBright, lineWidth: 0.9 });
  s.addImage({ path: R('zoom-paper-stage.png'), x: rX, y: rY, w: rW, h: rH });

  s.addNotes(
    'SLIDE 02 — HOW THE LLM PIPELINE GROUNDS EVERY TOKEN (1:00)\n' +
    '- Top row: our 4-stage deterministic loop — SHA-256 hashed Mathlib4 tokens feed an LLM Propose-Assess-Revise loop, pass through a deterministic JSON validator gate with 1-step repair, and compile to both declarative SVG and <= 2-page LaTeX PDFs.\n' +
    '- Bottom: instead of an unreadable full webpage, here are two magnified authentic panels from the running Studio — showing verbatim Lean 4 lines and ProofRecord expression/event IDs on the left mapped 1-to-1 into the model switcher and compiled Computer Modern proof on the right.'
  );
}

// =========================================================================
// SLIDE 03 — 3-TIER LLM REASONING LADDER (Functional 3D Math+LLM Visuals!)
// =========================================================================
{
  const s = addSlideShell({
    bgImage: null,
    dark: false,
    activeKey: 'LADDER',
    num: 3,
    title: 'Three Lean 4 benchmarks: ',
    accentTitle: 'rising LLM reasoning depth',
    statusPill: 'MATHLIB4 · ≤ 9 LINES',
  });

  const tiers = [
    {
      num: '01', lvl: 'TRIVIAL', lines: 2, hero: false,
      title: 'De Morgan', decl: 'Set.compl_union',
      img: R('three-llm_tier1_macro.jpg'),
      code: '(s ∪ t)ᶜ = sᶜ ∩ tᶜ := compl_sup',
      challenge: 'Unpack 1-word opaque macro',
      who: '1st-year undergrad',
    },
    {
      num: '02', lvl: 'COLLEGE-HARD', lines: 8, hero: false,
      title: 'Preconnected IVT', decl: 'intermediate_value_univ₂',
      img: R('three-llm_tier2_cover.jpg'),
      code: 'obtain ⟨x,_,hfg,hgf⟩ := isPreconnected_closed_iff…',
      challenge: 'Resist calculus bisection prior',
      who: 'College math student',
    },
    {
      num: '03', lvl: 'PROFESSOR-HARD', lines: 9, hero: true,
      title: 'Tychonoff', decl: 'isCompact_pi_infinite',
      img: R('three-llm_tier3_choice.jpg'),
      code: 'choose x hx using this; exact ⟨x, …⟩',
      challenge: 'Bridge ∀i, ∃a → Classical.choose',
      who: 'Math faculty / PhD',
    },
  ];

  tiers.forEach((tr, i) => {
    const x = 0.65 + i * 4.055;
    const cardW = 3.92;
    const imgW = 3.92, imgH = 2.576; // exact 1400x920 ratio 1.52174

    box(s, x, 1.38, cardW, 5.34, {
      fill: tr.hero ? C.crimsonDark : C.white,
      border: tr.hero ? C.crimsonDark : C.ruleLight,
      lineWidth: 0.9,
    });
    box(s, x, 1.38, cardW, 0.06, { fill: tr.hero ? C.crimsonBright : C.obsidian });

    s.addImage({ path: tr.img, x, y: 1.44, w: imgW, h: imgH });

    // Clean unobstructed card header below the 3D diagram (zero stickers over 3D labels!)
    txt(s, `${tr.num} · ${tr.lvl}`, x + 0.16, 4.10, 2.50, 0.20, 7.6, {
      fontFace: 'Bahnschrift', bold: true, color: tr.hero ? C.crimsonSoft : C.crimson, charSpacing: 0.9,
    });
    txt(s, `${tr.lines} lines`, x + 2.86, 4.10, 0.90, 0.20, 8.4, {
      fontFace: 'Consolas', bold: true, color: tr.hero ? C.crimsonSoft : C.crimson, align: 'right',
    });

    txt(s, tr.title, x + 0.16, 4.30, cardW - 0.32, 0.30, 15.5, {
      fontFace: 'Bahnschrift', bold: true, color: tr.hero ? C.white : C.obsidian,
    });
    txt(s, tr.decl, x + 0.16, 4.62, cardW - 0.32, 0.20, 8.0, {
      fontFace: 'Consolas', color: tr.hero ? C.silverDark : C.mutedLight,
    });

    // Single crisp verbatim Lean line
    box(s, x + 0.14, 4.90, cardW - 0.28, 0.46, {
      fill: tr.hero ? C.obsidian : C.alabaster, border: tr.hero ? C.darkRule : C.ruleLight, lineWidth: 0.65,
    });
    txt(s, tr.code, x + 0.22, 4.92, cardW - 0.44, 0.42, 7.4, {
      fontFace: 'Consolas', color: tr.hero ? C.white : C.obsidian, valign: 'mid',
    });

    // Explicit LLM reasoning task
    txt(s, 'LLM REASONING CHALLENGE', x + 0.16, 5.50, cardW - 0.32, 0.20, 7.4, {
      fontFace: 'Bahnschrift', bold: true, color: tr.hero ? C.crimsonSoft : C.crimson, charSpacing: 0.9,
    });
    txt(s, tr.challenge, x + 0.16, 5.72, cardW - 0.32, 0.28, 12.0, {
      fontFace: 'Bahnschrift', bold: true, color: tr.hero ? C.white : C.obsidian,
    });
    txt(s, tr.who, x + 0.16, 6.08, cardW - 0.32, 0.24, 9.0, {
      color: tr.hero ? C.silverDark : C.mutedLight,
    });
  });

  s.addNotes(
    'SLIDE 03 — THREE LEAN 4 BENCHMARKS: RISING LLM REASONING DEPTH (0:55)\n' +
    '- Every theorem is verbatim Mathlib4 <= 9 lines so reading overhead stays flat while the LLM reasoning challenge escalates sharply.\n' +
    '- Tier 1 tests unpacking an opaque 1-word macro (compl_sup). Tier 2 tests resisting textbook bisection priors to explain Mathlib’s closed-cover intersection. Tier 3 tests tracking ultrafilter projections across arbitrary fibers to Classical.choose.'
  );
}

// =========================================================================
// SLIDE 04 — REBUILT: WHY QWEN3.5-0.8B FAILS (MECHANISTIC LLM PRIOR HIJACK!)
// Kills random floating cubes & stacked card soup; shows real token-routing failure!
// =========================================================================
{
  const s = addSlideShell({
    bgImage: R('three-llm_dark_grid.jpg'),
    dark: true,
    activeKey: 'BASELINE',
    num: 4,
    title: 'Why Qwen3.5-0.8B fails: ',
    accentTitle: 'textbook prior hijack',
    statusPill: 'QUALITATIVE DISQUALIFICATION',
  });

  // Left: Real Lean 4 Input Token Block (anchored cleanly on left)
  const inX = 0.65, inY = 2.52, inW = 3.04, inH = 2.46;
  box(s, inX, inY, inW, inH, { fill: C.darkSurface, border: C.silverDark, lineWidth: 0.9 });
  box(s, inX, inY, 0.08, inH, { fill: C.white });
  txt(s, 'VERBATIM LEAN 4 TOKENS', inX + 0.22, inY + 0.18, inW - 0.34, 0.24, 8.4, {
    fontFace: 'Bahnschrift', bold: true, color: C.silverDark, charSpacing: 0.9,
  });
  txt(s, 'Set.compl_union\nintermediate_value_univ₂\nisPreconnected_closed_iff\nisCompact_pi_infinite\nClassical.choose', inX + 0.22, inY + 0.56, inW - 0.34, 1.38, 9.6, {
    fontFace: 'Consolas', color: C.white, lineSpacingMultiple: 1.48,
  });
  txt(s, 'Identical JSON contract & IDs', inX + 0.22, inY + 2.08, inW - 0.34, 0.24, 8.6, {
    color: C.crimsonSoft,
  });

  // Forking routing lines from Input -> TOP (0.8B Failure) and BOTTOM (Controlled Frontier Pair)
  ruleH(s, 3.69, 3.75, 0.34, C.silverDark, 1.4);
  ruleV(s, 4.03, 2.66, 2.74, C.silverDark, 1.4);
  arrowH(s, 4.03, 2.66, 4.46, C.crimsonBright, 1.8);
  arrowH(s, 4.03, 5.40, 4.46, C.white, 1.8);

  // TOP BRANCH: 0.8B PRIOR HIJACK & COLLAPSE (clean architectural split panel)
  const bX = 4.54, bW = 8.14;
  box(s, bX, 1.48, bW, 2.52, { fill: C.darkSurface, transparency: 8, border: C.crimsonBright, lineWidth: 0.95 });
  box(s, bX, 1.48, bW, 0.06, { fill: C.crimsonBright });

  txt(s, '0.8B', bX + 0.22, 1.66, 1.56, 0.88, 44, { fontFace: 'Bahnschrift', bold: true, color: C.white });
  txt(s, 'Qwen3.5-0.8B  ·  DISQUALIFIED', bX + 1.84, 1.72, 4.30, 0.30, 12.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimsonSoft,
  });
  txt(s, 'Suggested laptop baseline (course brief p. 3) · qualitative rejection only, zero fake scores', bX + 1.84, 2.04, 6.08, 0.26, 9.0, {
    color: C.silverDark,
  });

  // 3-column inline failure trace inside top panel (clean vertical hairlines, zero extra boxes!)
  const failCols = [
    ['TIER 1 · SETS', 'Drops Lean proofRef IDs\n& breaks SVG layout'],
    ['TIER 2 · IVT (HIJACK)', 'Locks onto "IVT" name →\nhallucinates [a,b] bisection'],
    ['TIER 3 · TYCHONOFF', 'Total JSON, scope &\nquantifier collapse'],
  ];
  failCols.forEach(([k, v], i) => {
    const cx = bX + 0.24 + i * 2.60;
    if (i > 0) ruleV(s, cx - 0.14, 2.64, 1.12, C.darkRule, 0.8);
    txt(s, k, cx, 2.64, 2.42, 0.24, 8.2, {
      fontFace: 'Bahnschrift', bold: true, color: i === 0 ? C.silverDark : C.crimsonSoft, charSpacing: 0.8,
    });
    txt(s, v, cx, 2.94, 2.42, 0.84, 10.2, { color: C.white, lineSpacingMultiple: 1.32 });
  });

  // BOTTOM BRANCH: CONTROLLED FRONTIER REASONING-EFFORT PAIR
  box(s, bX, 4.36, bW, 2.26, { fill: C.darkSurface, transparency: 10, border: C.darkRule, lineWidth: 0.9 });
  box(s, bX, 4.36, bW, 0.05, { fill: C.white });

  txt(s, 'CONTROLLED REPLACEMENT  ·  ISOLATE REASONING EFFORT, NOT SUB-1B COLLAPSE', bX + 0.24, 4.54, bW - 0.48, 0.24, 8.6, {
    fontFace: 'Bahnschrift', bold: true, color: C.silverDark, charSpacing: 0.9,
  });

  // Terra vs Astra side-by-side clean architectural blocks
  box(s, bX + 0.24, 4.94, 3.56, 1.42, { fill: C.obsidian, border: C.silverDark, lineWidth: 0.85, chamfer: 'one' });
  txt(s, 'GPT-6.1 Terra  ·  medium', bX + 0.42, 5.10, 3.24, 0.34, 13.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.white,
  });
  txt(s, 'Baseline frontier reasoning\nTests standard 1-pass & v1→v2 critique', bX + 0.42, 5.52, 3.24, 0.68, 9.6, {
    color: C.silverDark, lineSpacingMultiple: 1.32,
  });

  txt(s, 'vs.', bX + 3.84, 5.44, 0.46, 0.40, 12.0, {
    fontFace: 'Bahnschrift', bold: true, color: C.silverDark, align: 'center', valign: 'mid',
  });

  box(s, bX + 4.34, 4.94, 3.56, 1.42, { fill: C.crimsonDark, border: C.crimsonBright, lineWidth: 0.95, chamfer: 'one' });
  txt(s, 'GPT-6.2 Astra  ·  xhigh', bX + 4.52, 5.10, 3.24, 0.34, 13.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.white,
  });
  txt(s, 'Extra-high reasoning effort\nTests deep self-critique & formal rigor', bX + 4.52, 5.52, 3.24, 0.68, 9.6, {
    color: C.crimsonPale, lineSpacingMultiple: 1.32,
  });

  s.addNotes(
    'SLIDE 04 — WHY QWEN3.5-0.8B FAILS: TEXTBOOK PRIOR HIJACK (0:55)\n' +
    '- Instead of just saying 0.8B failed, this traces the exact LLM failure mechanism: seeing "intermediate_value", Qwen3.5-0.8B’s textbook calculus prior hijacks attention away from Mathlib’s actual closed-cover tokens (isPreconnected_closed_iff), hallucinating [a,b] bisection while dropping schema bindings.\n' +
    '- We record 0.8B qualitatively (zero fabricated numbers) and run a controlled reasoning-effort benchmark: GPT-6.1 Terra (medium) vs. GPT-6.2 Astra (xhigh).'
  );
}

// =========================================================================
// SLIDE 05 — QUANTITATIVE LLM REASONING BENCHMARK (Runs/Summary.json)
// =========================================================================
{
  const s = addSlideShell({
    bgImage: null,
    dark: false,
    activeKey: 'DATA',
    num: 5,
    title: 'Reasoning effort unlocks ',
    accentTitle: 'LLM self-critique (v1 → v2)',
    statusPill: 'MEASURED · SUMMARY.JSON',
  });

  const dials = [
    { y: 1.44, img: R('gauge-gate.png'), val: '3/3', lbl: 'Pass gate 1st try', sub: 'Terra: 2/3 (+1 repair)' },
    { y: 3.23, img: R('gauge-depth.png'), val: '+92%', lbl: 'Self-critique gain', sub: 'Terra stalls at +10%' },
    { y: 5.02, img: R('gauge-coverage.png'), val: '100%', lbl: 'Lean IDs covered', sub: 'Terra: 87.5% on Tier 3' },
  ];
  dials.forEach((d) => {
    box(s, 0.65, d.y, 3.16, 1.64, { fill: C.white, border: C.ruleLight, lineWidth: 0.8, chamfer: 'diag' });
    s.addImage({ path: d.img, x: 0.74, y: d.y + 0.10, w: 1.44, h: 1.44 });
    txt(s, d.val, 0.76, d.y + 0.55, 1.40, 0.52, 18.0, {
      fontFace: 'Bahnschrift', bold: true, color: C.obsidian, align: 'center', valign: 'mid',
    });
    txt(s, d.lbl, 2.24, d.y + 0.42, 1.48, 0.34, 11.0, { fontFace: 'Bahnschrift', bold: true, color: C.obsidian });
    txt(s, d.sub, 2.24, d.y + 0.80, 1.48, 0.44, 8.9, { color: C.mutedLight, lineSpacingMultiple: 1.2 });
  });

  txt(s, 'Outer crimson: Astra (xhigh)  ·  Inner gray: Terra (med)', 0.65, 6.72, 3.55, 0.20, 7.6, {
    fontFace: 'Consolas', color: C.mutedLight,
  });

  box(s, 3.96, 1.44, 4.46, 5.22, { fill: C.white, border: C.ruleLight, lineWidth: 0.8, chamfer: 'one' });
  s.addChart(
    pptx.ChartType.bar,
    [
      { name: 'Terra v1', labels: ['Tier 1', 'Tier 2', 'Tier 3'], values: [t1Terra.initialOperationCount, t2Terra.initialOperationCount, t3Terra.initialOperationCount] },
      { name: 'Terra v2', labels: ['Tier 1', 'Tier 2', 'Tier 3'], values: [t1Terra.revisedOperationCount, t2Terra.revisedOperationCount, t3Terra.revisedOperationCount] },
      { name: 'Astra v1', labels: ['Tier 1', 'Tier 2', 'Tier 3'], values: [t1Astra.initialOperationCount, t2Astra.initialOperationCount, t3Astra.initialOperationCount] },
      { name: 'Astra v2', labels: ['Tier 1', 'Tier 2', 'Tier 3'], values: [t1Astra.revisedOperationCount, t2Astra.revisedOperationCount, t3Astra.revisedOperationCount] },
    ],
    {
      x: 4.04, y: 1.52, w: 4.30, h: 5.06,
      barDir: 'col', barGrouping: 'clustered',
      showTitle: true, title: 'SVG Elements: 1st Draft (v1) → Critique (v2)',
      titleFontFace: 'Bahnschrift', titleFontSize: 10.8, titleColor: C.obsidian,
      chartColors: [C.barTerra1, C.barTerra2, C.barAstra1, C.barAstra2],
      showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0',
      dataLabelFontFace: 'Bahnschrift', dataLabelFontSize: 9.0, dataLabelColor: C.obsidian,
      showLegend: true, legendPos: 'b', legendFontFace: 'Segoe UI', legendFontSize: 8.8, legendColor: C.ink,
      catAxisLabelFontFace: 'Bahnschrift', catAxisLabelFontSize: 10.0, catAxisLabelColor: C.obsidian,
      valAxisLabelFontFace: 'Segoe UI', valAxisLabelFontSize: 8.8, valAxisLabelColor: C.mutedLight,
      valAxisMaxVal: 30,
      valGridLine: { color: 'E4E2DE', size: 0.5 }, catGridLine: { style: 'none' },
      catAxisLineShow: true, valAxisLineShow: false,
    }
  );

  box(s, 8.56, 1.44, 4.12, 5.22, { fill: C.white, border: C.ruleLight, lineWidth: 0.8, chamfer: 'one' });
  s.addChart(
    pptx.ChartType.bar,
    [
      { name: 'Terra (med)', labels: ['Lean Links', 'Claims', 'Steps', 'What-Ifs'], values: [aggTerra.avgCorrespondenceCount, aggTerra.avgClaimCount, aggTerra.avgStepCount, aggTerra.avgProbeCount] },
      { name: 'Astra (xhigh)', labels: ['Lean Links', 'Claims', 'Steps', 'What-Ifs'], values: [aggAstra.avgCorrespondenceCount, aggAstra.avgClaimCount, aggAstra.avgStepCount, aggAstra.avgProbeCount] },
    ],
    {
      x: 8.64, y: 1.52, w: 3.96, h: 5.06,
      barDir: 'col', barGrouping: 'clustered',
      showTitle: true, title: 'Mean Grounding Detail per Proof (v2)',
      titleFontFace: 'Bahnschrift', titleFontSize: 10.8, titleColor: C.obsidian,
      chartColors: [C.barTerra2, C.barAstra2],
      showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0.0',
      dataLabelFontFace: 'Bahnschrift', dataLabelFontSize: 9.0, dataLabelColor: C.obsidian,
      showLegend: true, legendPos: 'b', legendFontFace: 'Segoe UI', legendFontSize: 8.8, legendColor: C.ink,
      catAxisLabelFontFace: 'Bahnschrift', catAxisLabelFontSize: 9.6, catAxisLabelColor: C.obsidian,
      valAxisLabelFontFace: 'Segoe UI', valAxisLabelFontSize: 8.8, valAxisLabelColor: C.mutedLight,
      valAxisMaxVal: 10,
      valGridLine: { color: 'E4E2DE', size: 0.5 }, catGridLine: { style: 'none' },
      catAxisLineShow: true, valAxisLineShow: false,
    }
  );

  s.addNotes(
    'SLIDE 05 — REASONING EFFORT UNLOCKS LLM SELF-CRITIQUE (1:15)\n' +
    '- Measured directly from runs/summary.json across 6 isolated runs.\n' +
    '- Key LLM finding: both models start at similar Draft v1 sizes (11–16 ops), but only extra-high reasoning genuinely uses the Propose-Assess-Revise critique pass — Astra doubles visual operations (+92% avg: 11→24, 12→25, 16→26) while Terra stalls at +10%.'
  );
}

// =========================================================================
// SLIDE 06 — REBUILT: SURGICAL ZOOMED LLM OUTPUT DIFF (ZERO BOX-SOUP SLOP!)
// Kills cramped full-canvas multi-box flowcharts AND kills the 3 bottom cards!
// Shows zoomed, crystal-clear Tier 3 crops + direct diagnostic takeaways!
// =========================================================================
{
  const s = addSlideShell({
    bgImage: R('three-llm_dark_grid.jpg'),
    dark: true,
    activeKey: 'OUTPUTS',
    num: 6,
    title: 'Medium vs. xhigh reasoning: ',
    accentTitle: 'actual Tier 3 output diff',
    statusPill: 'ZOOMED SVG DIFF · TIER 3',
  });

  // LEFT COLUMN: GPT-6.1 TERRA (MEDIUM) — zoomed middle + choice band (1164x411 ratio 2.8321 -> 5.80" x 2.048")
  const colW = 5.80;
  const lX = 0.65;
  ruleH(s, lX, 1.44, colW, C.silverDark, 2.2);
  txt(s, 'GPT-6.1 TERRA (MEDIUM)', lX, 1.54, 3.80, 0.26, 10.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, charSpacing: 0.6,
  });
  txt(s, '17 ops  ·  87.5% cov.', lX + 3.85, 1.56, 1.95, 0.24, 9.0, {
    fontFace: 'Consolas', bold: true, color: C.crimsonSoft, align: 'right',
  });

  const terraH = 2.048;
  box(s, lX - 0.03, 1.92 - 0.03, colW + 0.06, terraH + 0.06, { fill: C.obsidian, border: C.darkRule, lineWidth: 0.85 });
  s.addImage({ path: R('svg-terra-crop.png'), x: lX, y: 1.92, w: colW, h: terraH });

  // Clean borderless LLM defect findings underneath Terra crop (ZERO extra boxes!)
  const terraFindings = [
    ['Corrupted math token:', 'emits broken glyph eval i??(s i)'],
    ['Dropped Lean binding:', 'misses expr_product_set (87.5% cov.)'],
    ['Shallow critique:', 'prose summary skips inverse-image identity'],
  ];
  terraFindings.forEach(([lead, rest], i) => {
    const fy = 4.46 + i * 0.44;
    dot(s, lX + 0.10, fy + 0.13, 0.08, C.crimsonBright);
    s.addText(
      [
        { text: lead + ' ', options: { fontFace: 'Bahnschrift', fontSize: 10.5, bold: true, color: C.crimsonSoft } },
        { text: rest, options: { fontFace: 'Segoe UI', fontSize: 10.2, color: C.silverDark } },
      ],
      { x: lX + 0.26, y: fy, w: colW - 0.30, h: 0.34, margin: 0, valign: 'mid' }
    );
  });

  // RIGHT COLUMN: GPT-6.2 ASTRA (XHIGH) — zoomed coordinate ledger + choose bridge (1152x453 ratio 2.5430 -> 5.80" x 2.281")
  const rX = 6.88;
  ruleH(s, rX, 1.44, colW, C.crimsonBright, 2.5);
  txt(s, 'GPT-6.2 ASTRA (XHIGH)', rX, 1.54, 3.80, 0.26, 10.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, charSpacing: 0.6,
  });
  txt(s, '26 ops  ·  100% cov.', rX + 3.85, 1.56, 1.95, 0.24, 9.0, {
    fontFace: 'Consolas', bold: true, color: C.white, align: 'right',
  });

  const astraH = 2.281;
  box(s, rX - 0.03, 1.92 - 0.03, colW + 0.06, astraH + 0.06, { fill: C.obsidian, border: C.crimsonBright, lineWidth: 1.0 });
  s.addImage({ path: R('svg-astra-crop.png'), x: rX, y: 1.92, w: colW, h: astraH });

  const astraFindings = [
    ['Exact inverse-image law:', 'renders A ∈ gᵢ ⇔ evalᵢ⁻¹(A) ∈ f'],
    ['Quantifier jump:', 'isolates ∀i, ∃a → choose → hx : ∀i'],
    ['Full formal grounding:', '100% Lean expression & event coverage'],
  ];
  astraFindings.forEach(([lead, rest], i) => {
    const fy = 4.46 + i * 0.44;
    dot(s, rX + 0.10, fy + 0.13, 0.08, C.white);
    s.addText(
      [
        { text: lead + ' ', options: { fontFace: 'Bahnschrift', fontSize: 10.5, bold: true, color: C.white } },
        { text: rest, options: { fontFace: 'Segoe UI', fontSize: 10.2, color: C.crimsonPale } },
      ],
      { x: rX + 0.26, y: fy, w: colW - 0.30, h: 0.34, margin: 0, valign: 'mid' }
    );
  });

  // Subtle vertical separator between left and right diff columns
  ruleV(s, 6.66, 1.46, 4.44, C.darkRule, 0.8);

  // Clean bottom single-line open-world summary (replaces 3 noisy white cards!)
  ruleH(s, 0.65, 6.14, 12.03, C.darkRule, 0.8);
  txt(s, 'OPEN-WORLD TEST (0 TEMPLATES):  6 runs invented 6 distinct metaphors  ·  Sets [Desk / Catalogue]  ·  IVT [Park / Register]  ·  Tychonoff [Workbench / Ledger]', 0.65, 6.28, 12.03, 0.28, 8.6, {
    fontFace: 'Consolas', color: C.silverDark, align: 'center',
  });

  s.addNotes(
    'SLIDE 06 — MEDIUM VS. XHIGH REASONING: ACTUAL TIER 3 OUTPUT DIFF (1:15)\n' +
    '- Zoomed directly onto the decisive step of both models’ actual SVG renders on Tier 3 Tychonoff.\n' +
    '- Left (Terra medium): stays at prose boxes, corrupts the preimage symbol into eval i??(s i), and omits expr_product_set.\n' +
    '- Right (Astra xhigh): writes the exact pushforward equivalence A ∈ gᵢ ⇔ evalᵢ⁻¹(A) ∈ f and visually isolates the Axiom of Choice jump from ∀i, ∃a to a single chosen function hx : ∀i.\n' +
    '- Across all 6 runs, models invented 6 completely distinct metaphors with zero hard-coded templates.'
  );
}

// =========================================================================
// SLIDE 07 — SAME LLM GROUNDING -> 2-PAGE MONOCHROME LATEX PDFs
// =========================================================================
{
  const s = addSlideShell({
    bgImage: null,
    dark: false,
    activeKey: 'PAPERS',
    num: 7,
    title: 'Same LLM grounding → ',
    accentTitle: '2-page monochrome LaTeX PDF',
    statusPill: '6 / 6 VERIFIED ≤ 2 PP',
  });

  // Slim left crimson pipeline monolith (clearly traces Lean -> LLM JSON -> 2 pp PDF)
  box(s, 0.65, 1.38, 3.04, 5.32, { fill: C.crimsonDark, chamfer: 'one' });
  box(s, 0.65, 1.38, 0.08, 5.32, { fill: C.crimsonBright });

  txt(s, '9 lines', 0.90, 1.60, 2.60, 0.52, 28, { fontFace: 'Bahnschrift', bold: true, color: C.white });
  txt(s, 'Mathlib4 Lean 4 source', 0.90, 2.12, 2.60, 0.24, 9.0, { fontFace: 'Consolas', color: C.crimsonSoft });

  arrowV(s, 1.32, 2.44, 2.78, C.white, 1.6);
  txt(s, 'LLM Manuscript JSON', 0.90, 2.84, 2.60, 0.26, 9.6, { fontFace: 'Bahnschrift', bold: true, color: C.crimsonPale });
  arrowV(s, 1.32, 3.16, 3.50, C.white, 1.6);

  txt(s, '2 pp', 0.90, 3.54, 2.60, 0.76, 44, { fontFace: 'Bahnschrift', bold: true, color: C.white });
  txt(s, '6 / 6 PDFs verified ≤ 2 pp', 0.90, 4.30, 2.60, 0.26, 10.2, { fontFace: 'Bahnschrift', bold: true, color: C.crimsonSoft });

  ruleH(s, 0.90, 4.70, 2.50, C.crimsonBright, 0.75);
  txt(s, 'KaTeX Computer Modern\nDerived Lemma + Proof\nBox-topology counterexample\nBooktabs Lean line alignment', 0.90, 4.86, 2.60, 1.42, 9.5, {
    color: C.white, lineSpacingMultiple: 1.44,
  });

  // Enlarged real monochrome Computer Modern 2-page Tychonoff spread (1407x1953 ratio 0.72043 -> 3.934" x 5.46")
  const cardH = 5.46, cardW = 3.934;
  s.addImage({ path: R('paper-gallery-p1.png'), x: 4.24, y: 1.26, w: cardW, h: cardH });
  s.addImage({ path: R('paper-gallery-p2.png'), x: 8.74, y: 1.26, w: cardW, h: cardH });

  txt(s, 'PAGE 1  ·  LLM-DERIVED THEOREM, LEMMA & PROOF', 4.24, 6.70, cardW, 0.20, 7.8, {
    fontFace: 'Bahnschrift', bold: true, color: C.mutedLight, align: 'center', charSpacing: 0.7,
  });
  txt(s, 'PAGE 2  ·  REMARKS, VERBATIM LEAN LINE TABLE & REFS', 8.74, 6.70, cardW, 0.20, 7.8, {
    fontFace: 'Bahnschrift', bold: true, color: C.mutedLight, align: 'center', charSpacing: 0.7,
  });

  s.addNotes(
    'SLIDE 07 — SAME LLM GROUNDING -> 2-PAGE MONOCHROME LATEX PDF (1:00)\n' +
    '- Mathematicians often prefer publication-grade prose over diagrams, so both Terra and Astra also generate dedicated formal manuscript JSONs compiled via offline KaTeX Computer Modern into pure black-and-white A4 PDFs verified strictly <= 2 pages with PyMuPDF (6/6 passing).\n' +
    '- Shown here: Astra’s 2-page Tychonoff exposition — complete with an explicit projection Lemma, continuous Proof with tombstone, box-topology counterexample Remark, and a booktabs Lean line-to-prose alignment table.'
  );
}

// =========================================================================
// SLIDE 08 — REBUILT: REAL LLM SAFETY GATE JSON DIFF & BOUNDARIES!
// Kills Tron mountains + kills 8-box soup! Shows verbatim Tier-1 JSON bug & repair + 4 ToolRequests!
// =========================================================================
{
  const s = addSlideShell({
    bgImage: R('three-llm_dark_grid.jpg'),
    dark: true,
    activeKey: 'GATE',
    num: 8,
    title: 'Deterministic LLM guardrails: ',
    accentTitle: 'real catch & boundaries',
    statusPill: 'MEASURED FAULT RECOVERY',
  });

  txt(s, 'REAL MEASURED LLM SCHEMA CATCH  ·  TIER 1 (GPT-6.1 TERRA MEDIUM)', 0.65, 1.42, 9.50, 0.24, 8.6, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimsonSoft, charSpacing: 1.0,
  });

  // LEFT CODE BLOCK: Real raw Terra JSON bug (plural proofRefs!)
  box(s, 0.65, 1.76, 4.46, 2.24, { fill: C.darkCode, border: C.crimsonBright, lineWidth: 0.9 });
  box(s, 0.65, 1.76, 0.08, 2.24, { fill: C.crimsonBright });
  txt(s, 'RAW v1 / v2 OUTPUT  ·  BLOCKED', 0.88, 1.88, 4.08, 0.24, 8.4, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimsonSoft, charSpacing: 0.8,
  });
  txt(s, '"options": [{\n  "id": "option0",\n  "proofRefs": ["hyp_x", "expr_lhs"]\n  // ✗ missing singular proofRef\n}]', 0.88, 2.20, 4.08, 1.24, 9.0, {
    fontFace: 'Consolas', color: C.white, lineSpacingMultiple: 1.32,
  });
  txt(s, '6 × UNKNOWN_PROBE_PROOF_REF kept raw in JSON', 0.88, 3.60, 4.08, 0.24, 8.6, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimsonSoft,
  });

  // CENTER GATE ARROW: 1-step bounded schema repair
  arrowH(s, 5.20, 2.86, 6.26, C.white, 1.8);
  txt(s, '1-step\nrepair', 5.18, 2.26, 1.12, 0.50, 8.8, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, align: 'center', lineSpacingMultiple: 1.12,
  });

  // RIGHT CODE BLOCK: Real repaired JSON accepted at 0 errors
  box(s, 6.34, 1.76, 4.18, 2.24, { fill: C.darkCode, border: C.silverDark, lineWidth: 0.85 });
  box(s, 6.34, 1.76, 0.08, 2.24, { fill: C.white });
  txt(s, 'REPAIRED DRAFT  ·  0 ERRORS · 100% COV.', 6.56, 1.88, 3.82, 0.24, 8.4, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, charSpacing: 0.8,
  });
  txt(s, '"options": [{\n  "id": "option0",\n  "proofRef": "hyp_x",   // ✓ bound\n  "explanation": "Outside both..."\n}]', 6.56, 2.20, 3.82, 1.24, 9.0, {
    fontFace: 'Consolas', color: C.white, lineSpacingMultiple: 1.32,
  });
  txt(s, 'Stored separately in repairedDraft', 6.56, 3.60, 3.82, 0.24, 8.6, {
    color: C.silverDark,
  });

  // FAR-RIGHT REAL TOOL REQUESTS LOGGED BY LLMS
  box(s, 10.68, 1.76, 2.00, 2.24, { fill: C.crimsonDark, border: C.crimsonBright, lineWidth: 0.9, chamfer: 'one' });
  txt(s, '4', 10.84, 1.84, 0.56, 0.56, 30, { fontFace: 'Bahnschrift', bold: true, color: C.white });
  txt(s, 'LLM Tool\nRequests', 11.42, 1.90, 1.16, 0.48, 10.0, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, lineSpacingMultiple: 1.12,
  });
  ruleH(s, 10.84, 2.48, 1.68, C.crimsonBright, 0.7);
  txt(s, '• Symbolic preimage\n• Quantifier explorer\n• Counterexample\n• Set shading', 10.84, 2.60, 1.74, 1.26, 8.2, {
    fontFace: 'Consolas', color: C.crimsonPale, lineSpacingMultiple: 1.48,
  });

  // BOTTOM HALF: CLEAN BORDERLESS 3-COLUMN TECHNICAL BOUNDARIES (ZERO BOX SOUP!)
  ruleH(s, 0.65, 4.44, 12.03, C.darkRule, 0.85);
  txt(s, 'OBSERVED TECHNICAL BOUNDARIES', 0.65, 4.58, 8.0, 0.24, 8.6, {
    fontFace: 'Bahnschrift', bold: true, color: C.silverDark, charSpacing: 1.2,
  });

  const lims = [
    ['01 · Pinned JSON → Live Lean', 'Current runs ground against verbatim Mathlib4 c2eaf80 ProofRecords; live Lean 4 InfoTree hooks are the clear next step.'],
    ['02 · Gate ≠ Formal Proof Checker', 'Our validator enforces IDs, scope discipline & SVG bounds deterministically, while natural-language prose still needs math review.'],
    ['03 · Reasoning Floor & Human Study', 'Sub-1B models collapse on Tier 2–3; technical & PDF checks are complete, and our 0–6 blinded human rubric is ready for Dec 23.'],
  ];
  lims.forEach(([head, body], i) => {
    const lx = 0.65 + i * 4.14;
    const lw = 3.74;
    ruleH(s, lx, 4.96, 0.86, C.crimsonBright, 2.2);
    txt(s, head, lx, 5.10, lw, 0.30, 12.6, { fontFace: 'Bahnschrift', bold: true, color: C.white });
    txt(s, body, lx, 5.48, lw, 1.12, 9.8, { color: C.silverDark, lineSpacingMultiple: 1.36 });
  });

  s.addNotes(
    'SLIDE 08 — DETERMINISTIC LLM GUARDRAILS: REAL CATCH & BOUNDARIES (1:00)\n' +
    '- Top: verbatim measured JSON defect from Tier 1 Terra — it emitted plural proofRefs instead of singular proofRef on 6 probe options. The validator blocked rendering, preserved all 6 raw errors in JSON, and recovered via 1 bounded repair step.\n' +
    '- Far right: across the 6 runs, LLMs also logged 4 structured ToolRequests asking for capabilities beyond our 8 v1 SVG tools (such as a symbolic preimage query and quantifier dependency explorer).\n' +
    '- Bottom: three clean engineering boundaries — static pinned corpus vs. live Lean InfoTree, structural gating vs. semantic math checking, and our ready 0–6 human study protocol.'
  );
}

// =========================================================================
// SLIDE 09 — NEW: SMALL-N HUMAN EVALUATION METHODOLOGY (STUDENTS & TEACHERS READING THE 6 PDFs)
// Light Alabaster visual-first experimental design slide — zero fabricated scores!
// =========================================================================
{
  const s = addSlideShell({
    bgImage: null,
    dark: false,
    activeKey: 'STUDY',
    num: 9,
    title: 'Human evaluation plan: ',
    accentTitle: 'students & teachers reading the 6 PDFs',
    statusPill: 'BLINDED · SMALL-N DESIGN',
  });

  // TOP BAR: THE 6 BLINDED MONOCHROME PDFs (model labels stripped -> Paper A / Paper B!)
  box(s, 0.65, 1.36, 12.03, 0.80, { fill: C.white, border: C.ruleLight, lineWidth: 0.8, chamfer: 'one' });
  box(s, 0.65, 1.36, 0.08, 0.80, { fill: C.crimson });
  txt(s, '6 BLINDED 2-PAGE PDFs', 0.88, 1.46, 3.60, 0.24, 9.2, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimson, charSpacing: 0.9,
  });
  txt(s, 'Strip model & effort headers → identical LaTeX Paper A / B', 0.88, 1.74, 4.90, 0.28, 9.6, {
    color: C.ink,
  });

  const pdfPairs = [
    ['T1 · De Morgan', 'A | B'],
    ['T2 · IVT Cover', 'A | B'],
    ['T3 · Tychonoff', 'A | B'],
  ];
  pdfPairs.forEach(([lbl, ab], i) => {
    const px = 6.08 + i * 2.16;
    box(s, px, 1.49, 1.98, 0.54, { fill: C.alabaster, border: C.ruleLight, lineWidth: 0.75 });
    box(s, px, 1.49, 0.06, 0.54, { fill: i === 2 ? C.crimson : C.obsidian });
    txt(s, lbl, px + 0.14, 1.54, 1.24, 0.44, 8.6, { fontFace: 'Bahnschrift', bold: true, color: C.obsidian, valign: 'mid' });
    box(s, px + 1.36, 1.59, 0.52, 0.34, { fill: i === 2 ? C.crimson : C.obsidian });
    txt(s, ab, px + 1.36, 1.59, 0.52, 0.34, 8.0, { fontFace: 'Consolas', bold: true, color: C.white, align: 'center', valign: 'mid' });
  });

  // MIDDLE SPLIT: TRACK A (STUDENTS) vs TRACK B (TEACHERS / FACULTY)
  // Left Card: TRACK A — STUDENTS (3 of 6 PDFs, cross-over T-A-T / A-T-A, never same proof twice!)
  const pY = 2.34, pH = 2.66, pW = 5.84;
  box(s, 0.65, pY, pW, pH, { fill: C.white, border: C.ruleLight, lineWidth: 0.85 });
  box(s, 0.65, pY, pW, 0.06, { fill: C.obsidian });

  txt(s, 'TRACK A · STUDENTS', 0.86, pY + 0.18, 2.80, 0.28, 12.2, { fontFace: 'Bahnschrift', bold: true, color: C.obsidian });
  txt(s, '3 of 6 PDFs / reader  ·  ~20 min', 3.56, pY + 0.21, 2.74, 0.24, 8.4, { fontFace: 'Consolas', color: C.mutedLight, align: 'right' });
  txt(s, '1 PDF per theorem (labels hidden) — prevents carry-over learning across versions', 0.86, pY + 0.50, 5.42, 0.26, 9.0, { color: C.mutedLight });

  // Visual cross-over sequence strips
  const stuRows = [
    ['Group 1', ['T1: Terra', 'T2: Astra', 'T3: Terra']],
    ['Group 2', ['T1: Astra', 'T2: Terra', 'T3: Astra']],
  ];
  stuRows.forEach(([grp, seq], r) => {
    const ry = pY + 0.90 + r * 0.46;
    txt(s, grp, 0.86, ry, 0.86, 0.34, 8.8, { fontFace: 'Bahnschrift', bold: true, color: C.obsidian, valign: 'mid' });
    seq.forEach((cell, c) => {
      const isA = cell.includes('Astra');
      const cx = 1.78 + c * 1.54;
      box(s, cx, ry, 1.36, 0.34, { fill: isA ? C.crimson : C.alabaster, border: isA ? C.crimson : C.ruleLight, lineWidth: 0.75 });
      txt(s, cell, cx, ry, 1.36, 0.34, 8.4, {
        fontFace: 'Consolas', bold: true, color: isA ? C.white : C.obsidian, align: 'center', valign: 'mid',
      });
      if (c < 2) arrowH(s, cx + 1.38, ry + 0.17, cx + 1.52, C.mutedLight, 1.0);
    });
  });

  ruleH(s, 0.86, pY + 1.92, 5.42, C.ruleLight, 0.7);
  txt(s, 'Blind 0–6 comprehension rubric (Assumptions 0–2 · Key Step 0–2 · Transfer 0–2)\nScored separately from Confidence & Clarity (1–5) to catch fluency illusion.', 0.86, pY + 2.02, 5.42, 0.52, 8.8, {
    color: C.ink, lineSpacingMultiple: 1.28,
  });

  // Right Card: TRACK B — TEACHERS / MATH FACULTY (All 6 PDFs in AB / BA counterbalanced pairs!)
  const rX = 6.84;
  box(s, rX, pY, pW, pH, { fill: C.white, border: C.ruleLight, lineWidth: 0.85 });
  box(s, rX, pY, pW, 0.06, { fill: C.crimson });

  txt(s, 'TRACK B · TEACHERS / FACULTY', rX + 0.21, pY + 0.18, 3.10, 0.28, 12.2, { fontFace: 'Bahnschrift', bold: true, color: C.crimson });
  txt(s, 'All 6 PDFs  ·  3 blinded pairs', rX + 3.16, pY + 0.21, 2.48, 0.24, 8.4, { fontFace: 'Consolas', color: C.mutedLight, align: 'right' });
  txt(s, 'Experts know the math — flip AB / BA read order to cancel anchoring', rX + 0.21, pY + 0.50, 5.42, 0.26, 9.2, { color: C.mutedLight });

  const tchRows = [
    ['Rev. Odd',  ['T1: T→A', 'T2: A→T', 'T3: T→A']],
    ['Rev. Even', ['T1: A→T', 'T2: T→A', 'T3: A→T']],
  ];
  tchRows.forEach(([grp, seq], r) => {
    const ry = pY + 0.90 + r * 0.46;
    txt(s, grp, rX + 0.21, ry, 0.92, 0.34, 8.8, { fontFace: 'Bahnschrift', bold: true, color: C.obsidian, valign: 'mid' });
    seq.forEach((cell, c) => {
      const aFirst = cell.includes('A→T');
      const cx = rX + 1.18 + c * 1.52;
      box(s, cx, ry, 1.38, 0.34, { fill: aFirst ? C.crimsonDark : C.obsidian, chamfer: 'one' });
      txt(s, cell, cx, ry, 1.38, 0.34, 8.4, {
        fontFace: 'Consolas', bold: true, color: C.white, align: 'center', valign: 'mid',
      });
    });
  });

  ruleH(s, rX + 0.21, pY + 1.92, 5.42, C.ruleLight, 0.7);
  txt(s, 'Audit against verbatim Lean 4: quantifier/assumption error count + clarity\n+ forced-choice blinded winner + brief margin annotations on each pair.', rX + 0.21, pY + 2.02, 5.42, 0.52, 8.8, {
    color: C.ink, lineSpacingMultiple: 1.28,
  });

  // BOTTOM STRIP: 4 CLEAN HAIRLINE BIAS & SMALL-N RIGOR CONTROLS (ZERO extra heavy boxes!)
  txt(s, 'BIAS & SMALL-N CONTROLS  (TARGET PILOT: ~6–12 STUDENTS · 2–4 TEACHERS · NO FABRICATED SCORES)', 0.65, 5.20, 12.03, 0.22, 8.2, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimson, charSpacing: 0.9,
  });

  const controls = [
    ['01 · Order & Fatigue', 'Counterbalance tier order (1→2→3 vs rotated) & AB/BA pairs so fatigue never hits one model.'],
    ['02 · Zero Framing Cue', 'Strip model names & effort tags; identical 2-pp Computer Modern styling removes visual bias.'],
    ['03 · Paired Baseline', 'Within-subject Astra − Terra deltas per reader cut individual math-background noise at small N.'],
    ['04 · Honest Small-N Stats', 'Report exact n, paired deltas, win/tie/loss counts & margin quotes — no underpowered p-hacking.'],
  ];
  controls.forEach(([head, body], i) => {
    const cx = 0.65 + i * 3.06;
    const cw = 2.84;
    ruleH(s, cx, 5.50, 0.74, i % 2 === 0 ? C.obsidian : C.crimson, 2.0);
    txt(s, head, cx, 5.60, cw, 0.24, 10.2, { fontFace: 'Bahnschrift', bold: true, color: C.obsidian });
    txt(s, body, cx, 5.88, cw, 0.80, 8.6, { color: C.ink, lineSpacingMultiple: 1.30 });
  });

  s.addNotes(
    'SLIDE 09 — HUMAN EVALUATION PLAN: STUDENTS & TEACHERS READING THE 6 PDFs (1:15)\n' +
    '- Because our sample size for a university course project will naturally be small (~6-12 students, ~2-4 teachers), design discipline matters more than chasing p-values.\n' +
    '- First, blind all 6 PDFs by stripping model/effort headers into identical Paper A / Paper B sheets so framing bias disappears.\n' +
    '- Second, split by role: Students read ONLY 3 of the 6 PDFs (one per theorem, cross-over T-A-T vs A-T-A) so reading Terra never leaks the trick into Astra (preventing carry-over learning), and answer blind 0-6 comprehension/transfer questions separated from self-rated confidence (catching fluency illusion).\n' +
    '- Teachers already know these theorems, so they review all 6 PDFs as 3 blinded pairs with AB/BA order flipping across tiers and reviewers to cancel anchoring bias, auditing directly against the verbatim Lean 4 code.\n' +
    '- Finally, we analyze within-subject paired deltas, exact n, win/tie/loss counts, and qualitative margin notes — honest small-N evidence with zero fabricated scores.'
  );
}

// =========================================================================
// SLIDE 10 — CLEAN BORDERLESS DARK OBSIDIAN SOURCES & AI DISCLOSURE (L/D Alternation!)
// =========================================================================
{
  const s = addSlideShell({
    bgImage: R('three-llm_dark_grid.jpg'),
    dark: true,
    activeKey: 'SOURCES',
    num: 10,
    title: 'Sources & ',
    accentTitle: 'Generative AI disclosure',
    statusPill: 'DEC 23 FINAL REPORT',
  });

  // Left column (clean borderless dark typography)
  ruleH(s, 0.65, 1.54, 1.10, C.white, 2.2);
  txt(s, 'IMPLEMENTATION & BENCHMARK SOURCES', 0.65, 1.68, 5.50, 0.24, 8.8, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimsonSoft, charSpacing: 1.1,
  });

  const refs = [
    ['[01] Mathlib4 c2eaf80 — verbatim Lean 4 theorems', REFS.mathlib],
    ['[02] Paperproof — formal proof tree baseline', REFS.paperproof],
    ['[03] ProofWidgets4 — Lean interactive UI target', REFS.proofwidgets],
    ['[04] LeanTutor (2025) — LLM formal proof tutoring', REFS.leantutor],
    ['[05] KaTeX Computer Modern — offline ≤ 2 pp PDF', REFS.katex],
    ['[06] Three.js WebGL — functional 3D LLM diagrams', REFS.threejs],
  ];
  refs.forEach(([label, url], i) => {
    txt(s, label, 0.65, 2.10 + i * 0.44, 5.56, 0.30, 10.4, {
      color: i === 0 ? C.white : C.crimsonPale, bold: i === 0, hyperlink: { url },
    });
  });

  ruleH(s, 0.65, 4.86, 5.45, C.darkRule, 0.8);
  txt(s, 'Foundational CST & pedagogy literature (Shneiderman, Nakakoji, Gentner, Ainsworth, ProTeGi, TextGrad) as cited in the Oct 26 proposal.', 0.65, 4.98, 5.50, 0.44, 8.6, {
    italic: true, color: C.silverDark, lineSpacingMultiple: 1.24,
  });

  ruleV(s, 6.48, 1.54, 3.92, C.darkRule, 0.9);

  // Right column: Transparent LLM Role Separation
  ruleH(s, 6.82, 1.54, 1.10, C.crimsonBright, 2.2);
  txt(s, 'GENERATIVE AI ROLE DISCLOSURE', 6.82, 1.68, 5.80, 0.24, 8.8, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, charSpacing: 1.1,
  });

  const roles = [
    ['Subject Models', 'GPT-6.2 Astra (xhigh) · GPT-6.1 Terra (medium)\n6 isolated visual runs + 6 formal manuscripts in runs/'],
    ['Failed Baseline', 'Qwen3.5-0.8B (course brief p. 3)\nQualitatively disqualified · zero fabricated scores'],
    ['Engineering & Slides', 'Gemini 4 Neon · Codex (Oct proposal)\nStudio code, PDF compiler, 3D diagrams & slide build'],
  ];
  roles.forEach(([role, detail], i) => {
    const y = 2.12 + i * 1.10;
    if (i > 0) ruleH(s, 6.82, y - 0.14, 5.86, C.darkRule, 0.75);
    txt(s, role, 6.82, y, 1.72, 0.32, 11.0, { fontFace: 'Bahnschrift', bold: true, color: C.crimsonSoft });
    txt(s, detail, 8.62, y - 0.02, 4.06, 0.78, 10.0, { color: C.silverDark, lineSpacingMultiple: 1.28 });
  });

  // Slim crimson bottom integrity bar
  box(s, 0.65, 5.82, 12.03, 0.60, { fill: C.crimsonDark, border: C.crimsonBright, lineWidth: 0.8, chamfer: 'one' });
  box(s, 0.65, 5.82, 0.09, 0.60, { fill: C.crimsonBright });
  txt(s, 'Verbatim Mathlib4 c2eaf80   ·   Measured runs/summary.json   ·   6 verified ≤ 2 pp PDFs   ·   7/7 automated tests passing', 0.94, 5.94, 11.46, 0.36, 10.0, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, valign: 'mid', charSpacing: 0.4,
  });

  s.addNotes(
    'SLIDE 10 — SOURCES & GENERATIVE AI DISCLOSURE\n' +
    '- Left: implementation, verification, and benchmark references new since October, with a single-line pointer back to our Oct 26 proposal for foundational literature.\n' +
    '- Right: explicit role separation between our controlled LLM experimental subjects (Terra & Astra), the qualitatively disqualified 0.8B baseline, and engineering/slide assistance.'
  );
}

const outPath = path.join(__dirname, 'proof-explanation-studio-demo-results.pptx');
pptx.writeFile({ fileName: outPath }).then(() => {
  console.log('Wrote 10-slide LLM-themed functional deck:', outPath);
});
