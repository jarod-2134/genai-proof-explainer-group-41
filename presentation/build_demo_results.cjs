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
const TOTAL_SLIDES = 9;

const pptx = new pptxgen();
pptx.layout = 'LAYOUT_WIDE'; // 13.333" x 7.5"
pptx.title = 'Proof Explanation Studio — Demo & Results';
pptx.author = '4036GENAIY Research Project Team';
pptx.subject = 'Alabaster, Obsidian & Deep Lacquer Crimson · 9-Slide Demo & Results Deck';
pptx.lang = 'en-GB';
pptx.theme = { headFontFace: 'Bahnschrift', bodyFontFace: 'Segoe UI', lang: 'en-GB' };

const S = pptx.ShapeType;

// Alabaster + Obsidian + Deep Lacquer Crimson Palette (6-digit hex only, no '#')
const C = {
  alabaster: 'EFEFED',    // crisp cool light architectural canvas
  white: 'FFFFFF',        // pure chamfered card surface
  stone: 'E2E0DC',        // subtle light card inset / track
  ruleLight: 'D0CECA',    // crisp light-mode hairline
  obsidian: '0E0D0F',     // deep matte jet black
  ink: '242226',          // crisp dark body ink on light canvas
  mutedLight: '625E63',   // secondary text on light canvas
  darkSurface: '160E10',  // dark obsidian-oxblood card surface
  darkRule: '3D1A1E',     // hairline on crimson/obsidian surfaces
  crimson: '8C161B',      // signature deep lacquer crimson
  crimsonDark: '5B0D11',  // deep velvet oxblood banner
  crimsonBright: 'C4252B',// focal data peak / ruby accent
  crimsonSoft: 'E89EA2',  // light readable rose-tinted text on dark crimson
  crimsonPale: 'F4DFE0',  // subtle rose-tint fill on light canvas
  barTerra1: 'C8C5C1',    // Terra v1 neutral light bar
  barTerra2: '6E6B70',    // Terra v2 neutral charcoal bar
  barAstra1: 'BC6E72',    // Astra v1 muted rose bar
  barAstra2: '9E181E',    // Astra v2 lacquer crimson bar
  silverDark: 'B6AEB0',   // secondary readable text on dark slides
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
  { key: 'STUDIO', label: 'BUILT' },
  { key: 'LADDER', label: 'CORPUS' },
  { key: 'BASELINE', label: '0.8B CASE' },
  { key: 'DATA', label: 'BENCHMARK' },
  { key: 'OUTPUTS', label: 'SVG WORLDS' },
  { key: 'PAPERS', label: '2-PP PDFS' },
  { key: 'LIMITS', label: 'GATE & LIMITS' },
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
    lineSpacingMultiple: opts.lineSpacingMultiple || 1.12,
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

// Architectural rectangle / chamfered cut-corner card (Signature motif from reference!)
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

// Unified Perimeter Navigation Chrome (adapts seamlessly to Light Alabaster or Dark Crimson slides!)
function addChrome(slide, { activeKey, num, statusPill = 'MATHLIB4 · C2EAF80', dark = false }) {
  const accentEdge = dark ? C.crimsonBright : C.crimson;
  const activeTxt = dark ? C.white : C.obsidian;
  const inactiveTxt = dark ? '9E7F82' : '8B868B';
  const pillFill = dark ? C.obsidian : C.obsidian;
  const pillBorder = dark ? C.darkRule : C.obsidian;
  const footerBg = dark ? C.obsidian : C.white;
  const footerBorder = dark ? C.darkRule : C.ruleLight;
  const footerTxt = dark ? C.silverDark : C.mutedLight;

  // Flush top-left crimson edge tab
  box(slide, 0, 0.28, 0.14, 0.54, { fill: accentEdge });

  // Top horizontal navigation rail (tightened so all 9 items clear the top-right status pill cleanly)
  let nx = 0.65;
  NAV_ITEMS.forEach((item) => {
    const isAct = item.key === activeKey;
    const itemW = item.label.length * 0.080 + 0.22;
    if (isAct) {
      box(slide, nx - 0.05, 0.36, itemW + 0.04, 0.30, {
        fill: dark ? C.white : C.crimson, chamfer: 'diag',
      });
    }
    txt(slide, item.label, nx, 0.40, itemW, 0.22, 7.6, {
      fontFace: 'Bahnschrift',
      bold: true,
      color: isAct ? (dark ? C.obsidian : C.white) : inactiveTxt,
      charSpacing: 0.8,
      valign: 'mid',
    });
    nx += itemW + 0.045;
  });

  // Top-right chamfered status pill
  box(slide, 10.66, 0.36, 2.02, 0.32, {
    fill: pillFill, border: pillBorder, lineWidth: 0.75, chamfer: 'diag',
  });
  dot(slide, 10.84, 0.52, 0.075, C.crimsonBright);
  txt(slide, statusPill, 10.97, 0.40, 1.62, 0.24, 8.0, {
    fontFace: 'Consolas', color: C.white, valign: 'mid',
  });

  // Bottom-left chamfered course badge
  box(slide, 0.65, 6.96, 2.46, 0.30, {
    fill: footerBg, border: footerBorder, lineWidth: 0.7, chamfer: 'one',
  });
  box(slide, 0.65, 6.96, 0.08, 0.30, { fill: accentEdge });
  txt(slide, '4036GENAIY · LEIDEN UNIV.', 0.84, 6.99, 2.20, 0.24, 8.0, {
    fontFace: 'Bahnschrift', bold: true, color: footerTxt, charSpacing: 0.8, valign: 'mid',
  });

  // Bottom-center 4-phase dots
  const phase = num <= 2 ? 0 : num <= 4 ? 1 : num <= 7 ? 2 : 3;
  for (let d = 0; d < 4; d++) {
    dot(slide, 6.38 + d * 0.19, 7.11, d === phase ? 0.085 : 0.055, d === phase ? accentEdge : inactiveTxt);
  }

  // Bottom-right slide index + flush vertical crimson edge anchor
  txt(slide, `${String(num).padStart(2, '0')} / 0${TOTAL_SLIDES}`, 11.42, 6.98, 1.04, 0.26, 9.5, {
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
        { text: title, options: { fontFace: 'Bahnschrift', fontSize: 28, bold: true, color: mainCol } },
        { text: accentTitle, options: { fontFace: 'Bahnschrift', fontSize: 28, bold: true, color: accCol } },
      ],
      { x: 0.65, y: 0.90, w: 12.03, h: 0.56, margin: 0, valign: 'mid' }
    );
  } else {
    txt(slide, title, 0.65, 0.90, 12.03, 0.56, 28, {
      fontFace: 'Bahnschrift', bold: true, color: mainCol, valign: 'mid',
    });
  }
  return slide;
}

// =========================================================================
// SLIDE 01 — COVER POSTER (Alabaster + Right Deep Crimson 3D Portal — Reference Hero!)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.alabaster };

  // Right-side dramatic framed crimson 3D hero portal (exact 1600x1400 ratio = 1.1429 -> 6.08" x 5.32")
  const pX = 6.60, pY = 1.12, pW = 6.08, pH = 5.32;
  box(s, pX - 0.08, pY - 0.08, pW + 0.16, pH + 0.16, { fill: C.crimsonDark });
  box(s, pX - 0.08, pY - 0.08, 1.40, 0.08, { fill: C.crimsonBright });
  s.addImage({ path: R('three-s01_cover_portal.jpg'), x: pX, y: pY, w: pW, h: pH });

  // Floating obsidian chamfered stat chips over the crimson portal (directly echoes reference 68% / 20+ / 2k+ badges!)
  const floatChips = [
    { x: 7.04, y: 1.54, big: '3', lbl: 'TIERS ≤ 9L' },
    { x: 10.94, y: 2.38, big: '6', lbl: 'MODEL RUNS' },
    { x: 7.22, y: 5.24, big: '≤2pp', lbl: 'LATEX PDFS' },
  ];
  floatChips.forEach((fc) => {
    box(s, fc.x, fc.y, 1.34, 0.72, {
      fill: C.obsidian, transparency: 14, border: C.crimsonBright, lineWidth: 0.9, chamfer: 'diag',
    });
    txt(s, fc.big, fc.x, fc.y + 0.06, 1.34, 0.38, 18, {
      fontFace: 'Bahnschrift', bold: true, color: C.white, align: 'center',
    });
    txt(s, fc.lbl, fc.x, fc.y + 0.44, 1.34, 0.22, 7.5, {
      fontFace: 'Bahnschrift', bold: true, color: C.crimsonSoft, align: 'center', charSpacing: 0.7,
    });
  });

  // Top chrome (on alabaster)
  addChrome(s, { activeKey: 'COVER', num: 1, statusPill: 'DEC 7 · DEMO & RESULTS', dark: false });

  // Left: Giant bold condensed obsidian hero stack (mirroring DEMON AWAKEN bold black display on alabaster!)
  txt(s, 'PROOF', 0.65, 1.24, 5.75, 1.02, 58, {
    fontFace: 'Bahnschrift', bold: true, color: C.obsidian, charSpacing: 1.2,
  });
  txt(s, 'EXPLANATION', 0.65, 2.16, 5.85, 0.88, 44, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimson, charSpacing: 0.8,
  });
  txt(s, 'STUDIO', 0.65, 2.94, 5.75, 1.02, 58, {
    fontFace: 'Bahnschrift', bold: true, color: C.obsidian, charSpacing: 1.2,
  });

  ruleH(s, 0.65, 4.10, 5.45, C.crimson, 1.5);
  txt(s, 'Built & benchmarked since October’s proposal:\ndeterministic Lean 4 grounding, controlled model\nruns, and compiled monochrome 2-page papers.', 0.65, 4.28, 5.45, 0.96, 12.2, {
    color: C.ink, lineSpacingMultiple: 1.34,
  });

  // Twin chamfered buttons (exact DEMON AWAKEN deep-crimson + obsidian CTA rhythm!)
  box(s, 0.65, 5.48, 2.58, 0.48, { fill: C.crimson, chamfer: 'diag' });
  txt(s, 'TERRA (MED) vs. ASTRA (XHIGH)', 0.65, 5.48, 2.58, 0.48, 9.2, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, align: 'center', valign: 'mid', charSpacing: 0.6,
  });
  box(s, 3.42, 5.48, 2.48, 0.48, { fill: C.obsidian, chamfer: 'diag' });
  txt(s, '7 / 7 TESTS · 6 / 6 PDFS', 3.42, 5.48, 2.48, 0.48, 9.2, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, align: 'center', valign: 'mid', charSpacing: 0.6,
  });

  s.addNotes(
    'SLIDE 01 — OPENING (0:35)\n' +
    '- Pick up directly where our October 26 proposal stopped: no repeated theory pitch — this presentation reports our working implementation, empirical failures, quantitative benchmark, actual SVG/PDF outputs, and technical boundaries.\n' +
    '- Across 3 compact Mathlib4 proofs (<= 9 lines), we built a deterministic verification gate, tested Qwen3.5-0.8B (disqualified qualitatively), and ran 6 isolated visual + 6 formal paper comparisons between GPT-6.1 Terra (medium) and GPT-6.2 Astra (xhigh).'
  );
}

// =========================================================================
// SLIDE 02 — WHAT WE BUILT (Deep Crimson Lacquer Banner + 2x2 White Chamfered Cards!)
// Directly channels DEMON AWAKEN's "About Us" deep red banner + white 01-04 cards!
// =========================================================================
{
  const s = addSlideShell({
    bgImage: R('three-s02_crimson_stage.jpg'),
    dark: true,
    activeKey: 'STUDIO',
    num: 2,
    title: 'What we built: ',
    accentTitle: 'deterministic studio & gate',
    statusPill: '7 / 7 TESTS PASSING',
  });

  // Left: Real unclipped Studio UI capture (1600x940 exact ratio 1.702 -> 7.42" x 4.36")
  const uiX = 0.65, uiY = 1.78, uiW = 7.42, uiH = 4.36;
  box(s, uiX - 0.06, uiY - 0.06, uiW + 0.12, uiH + 0.12, { fill: C.obsidian, border: C.crimsonSoft, lineWidth: 0.9 });
  s.addImage({ path: R('studio-ui-main.png'), x: uiX, y: uiY, w: uiW, h: uiH });

  // Crisp white chamfered caption pill underneath (single top-right bevel keeps left square!)
  box(s, uiX, 6.26, 4.95, 0.34, { fill: C.white, chamfer: 'one' });
  box(s, uiX, 6.26, 0.08, 0.34, { fill: C.obsidian });
  txt(s, 'ACTUAL BUILT APP · LEAN SOURCE + GROUNDING + 2-PP PAPER', uiX + 0.18, 6.28, 4.65, 0.30, 8.2, {
    fontFace: 'Bahnschrift', bold: true, color: C.obsidian, valign: 'mid', charSpacing: 0.7,
  });

  // Right: 2x2 Crisp WHITE chamfered cards (01 / 02 / 03 / 04) floating over deep lacquer crimson!
  const cards = [
    ['01', 'Pinned Corpus', 'SHA-256 hashed Mathlib4 c2eaf80 expressions, events & scopes'],
    ['02', 'Validator Gate', 'Blocks bad Lean IDs, scope leaks & SVG bounds · 1-step repair'],
    ['03', 'LaTeX Compiler', 'Offline KaTeX Computer Modern → strictly ≤ 2 pp A4 PDFs'],
    ['04', 'Zero-Dep Stack', 'Pure Python stdlib server + declarative SVG · 7/7 tests pass'],
  ];
  cards.forEach(([num, title, body], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx = 8.40 + col * 2.20;
    const cy = 1.74 + row * 2.38;
    const cw = 2.06, ch = 2.18;
    box(s, cx, cy, cw, ch, { fill: C.white, chamfer: 'diag' });
    box(s, cx, cy, 0.56, 0.06, { fill: C.crimson });
    txt(s, num, cx + 0.16, cy + 0.16, 0.72, 0.36, 18, { fontFace: 'Bahnschrift', bold: true, color: C.crimson });
    txt(s, title, cx + 0.16, cy + 0.56, cw - 0.32, 0.36, 13.5, { fontFace: 'Bahnschrift', bold: true, color: C.obsidian });
    txt(s, body, cx + 0.16, cy + 0.98, cw - 0.32, 1.06, 10.0, { color: C.ink, lineSpacingMultiple: 1.28 });
  });

  s.addNotes(
    'SLIDE 02 — WHAT WE ACTUALLY BUILT (1:00)\n' +
    '- Left: unedited capture of our implemented Proof Explanation Studio showing verbatim Lean 4 source, ProofRecord expression/event/scope tags, and the rendered 2-page monochrome paper view alongside an interactive SVG toggle.\n' +
    '- Right: the four engineering components built since October — SHA-256 pinned Mathlib4 corpus, deterministic validator with bounded 1-step repair, offline KaTeX Computer Modern PDF compiler, and pure Python stdlib backend verified by 7 automated unit tests.'
  );
}

// =========================================================================
// SLIDE 03 — REDESIGNED CORPUS: 3-TIER COMPACT PROOF LADDER (Alabaster Gallery!)
// Directly channels DEMON AWAKEN's "Our Collection" light canvas + crimson hero card!
// =========================================================================
{
  const s = addSlideShell({
    bgImage: null,
    dark: false,
    activeKey: 'LADDER',
    num: 3,
    title: 'Redesigned corpus: ',
    accentTitle: 'three Mathlib4 proofs, ≤ 9 lines',
    statusPill: '3D THREE.JS SCULPTURES',
  });

  const tiers = [
    {
      num: '01', lvl: 'TRIVIAL', lines: 2, hero: false,
      title: 'De Morgan', decl: 'Set.compl_union',
      img: R('three-tier1_demorgan.jpg'),
      code: 'theorem compl_union (s t : Set α) :\n  (s ∪ t)ᶜ = sᶜ ∩ tᶜ := compl_sup',
      focus: 'Boolean algebra delegation',
      who: '1st-year undergrad',
    },
    {
      num: '02', lvl: 'COLLEGE-HARD', lines: 8, hero: false,
      title: 'Preconnected IVT', decl: 'intermediate_value_univ₂',
      img: R('three-tier2_ivt.jpg'),
      code: 'obtain ⟨x, _, hfg, hgf⟩ := isPreconnected_closed_iff…\nexact ⟨x, le_antisymm hfg hgf⟩',
      focus: 'Closed cover · no bisection',
      who: 'College math student',
    },
    {
      num: '03', lvl: 'PROFESSOR-HARD', lines: 9, hero: true,
      title: 'Tychonoff', decl: 'isCompact_pi_infinite',
      img: R('three-tier3_tychonoff.jpg'),
      code: 'simp only [isCompact_iff_ultrafilter_le_nhds, …]\nchoose x hx using this; exact ⟨x, …⟩',
      focus: 'Ultrafilters + Axiom of Choice',
      who: 'Math faculty / PhD',
    },
  ];

  tiers.forEach((tr, i) => {
    const x = 0.65 + i * 4.14;
    const cardW = 3.74;
    const imgW = 3.50, imgH = 2.30; // exact 1400x920 ratio 1.5217

    // Clean sharp gallery card with crisp crimson/obsidian top accent bar (zero corner clipping on image or bottom text!)
    box(s, x, 1.62, cardW, 5.06, {
      fill: tr.hero ? C.crimsonDark : C.white,
      border: tr.hero ? C.crimsonDark : C.ruleLight,
      lineWidth: 0.9,
    });
    box(s, x, 1.62, cardW, 0.06, { fill: tr.hero ? C.crimsonBright : C.obsidian });

    // 3D Three.js obsidian-crimson mathematical sculpture
    s.addImage({ path: tr.img, x: x + 0.12, y: 1.76, w: imgW, h: imgH });

    // Chamfered tier badge overlaid on top-left of sculpture
    box(s, x + 0.22, 1.86, 1.98, 0.28, { fill: C.obsidian, chamfer: 'one' });
    txt(s, `${tr.num} · ${tr.lvl}`, x + 0.30, 1.87, 1.84, 0.26, 8.2, {
      fontFace: 'Bahnschrift', bold: true, color: tr.hero ? C.crimsonSoft : C.white, charSpacing: 0.8, valign: 'mid',
    });

    // Title & Mathlib declaration
    txt(s, tr.title, x + 0.16, 4.18, cardW - 0.32, 0.36, 18.5, {
      fontFace: 'Bahnschrift', bold: true, color: tr.hero ? C.white : C.obsidian,
    });
    txt(s, `${tr.lines} lines  ·  ${tr.decl}`, x + 0.16, 4.56, cardW - 0.32, 0.24, 9.2, {
      fontFace: 'Consolas', color: tr.hero ? C.crimsonSoft : C.crimson,
    });

    // Verbatim Lean code inset
    box(s, x + 0.14, 4.88, cardW - 0.28, 0.86, {
      fill: tr.hero ? C.obsidian : C.alabaster, border: tr.hero ? C.darkRule : C.ruleLight, lineWidth: 0.65,
    });
    txt(s, tr.code, x + 0.24, 4.94, cardW - 0.48, 0.74, 8.0, {
      fontFace: 'Consolas', color: tr.hero ? C.white : C.obsidian, valign: 'mid', lineSpacingMultiple: 1.24,
    });

    // Takeaway & reader tier
    txt(s, tr.focus, x + 0.16, 5.88, cardW - 0.32, 0.32, 13.0, {
      fontFace: 'Bahnschrift', bold: true, color: tr.hero ? C.white : C.obsidian,
    });
    txt(s, tr.who, x + 0.16, 6.22, cardW - 0.32, 0.26, 10.2, {
      color: tr.hero ? C.silverDark : C.mutedLight,
    });
  });

  s.addNotes(
    'SLIDE 03 — REDESIGNED COMPACT 3-TIER PROOF CORPUS (0:55)\n' +
    '- Unlike October’s introductory proposal sketches (pigeonhole, real interval walk, primes), we curated three verbatim Mathlib4 theorems all <= 9 lines so conceptual difficulty rises sharply from undergrad to professor level without reading fatigue.\n' +
    '- Each bespoke Three.js sculpture encodes the proof’s true structure: Boolean complement outside interlocking sets (Tier 1), two closed covers meeting along f(x)=g(x) without bisection (Tier 2), and converging coordinate ultrafilters pierced by Classical.choose (Tier 3).'
  );
}

// =========================================================================
// SLIDE 04 — FIRST FINDING: QWEN3.5-0.8B COLLAPSE (Obsidian + Crimson Smoke)
// =========================================================================
{
  const s = addSlideShell({
    bgImage: R('three-s05_collapse.jpg'),
    dark: true,
    activeKey: 'BASELINE',
    num: 4,
    title: 'Qwen3.5-0.8B ',
    accentTitle: 'disqualified on higher proofs',
    statusPill: 'QUALITATIVE REJECTION',
  });

  txt(s, '0.8B', 0.65, 1.78, 4.10, 1.38, 76, { fontFace: 'Bahnschrift', bold: true, color: C.white });
  txt(s, 'Qwen3.5-0.8B', 0.65, 3.22, 4.00, 0.40, 20, { fontFace: 'Bahnschrift', bold: true, color: C.crimsonSoft });
  txt(s, 'Course brief baseline (p. 3)\nUnusable on Tier 2–3 Lean math', 0.65, 3.68, 4.00, 0.70, 13, {
    color: C.silverDark, lineSpacingMultiple: 1.3,
  });

  box(s, 0.65, 5.74, 3.84, 0.78, {
    fill: C.darkSurface, transparency: 14, border: C.crimsonBright, lineWidth: 0.9, chamfer: 'one',
  });
  box(s, 0.65, 5.74, 0.08, 0.78, { fill: C.crimsonBright });
  txt(s, 'Qualitative rejection only\nZero fabricated benchmark scores', 0.88, 5.84, 3.48, 0.58, 11.2, {
    italic: true, color: C.crimsonSoft, lineSpacingMultiple: 1.25,
  });

  const fails = [
    ['!', 'Tier 1 · Sets', 'Fragile IDs & layout', false],
    ['×', 'Tier 2 · IVT', 'Hallucinated bisection', true],
    ['×', 'Tier 3 · Tychonoff', 'Structural collapse', true],
  ];
  fails.forEach(([sym, tier, msg, isFail], i) => {
    const y = 1.76 + i * 1.10;
    box(s, 5.20, y, 7.48, 0.90, {
      fill: C.darkSurface, transparency: 14, border: isFail ? C.crimsonBright : C.darkRule, lineWidth: 0.85, chamfer: 'diag',
    });
    box(s, 5.42, y + 0.19, 0.52, 0.52, {
      fill: isFail ? C.crimson : C.obsidian, border: isFail ? C.crimsonBright : C.silverDark, lineWidth: 0.8, chamfer: 'one',
    });
    txt(s, sym, 5.42, y + 0.19, 0.52, 0.52, 19, {
      fontFace: 'Bahnschrift', bold: true, color: C.white, align: 'center', valign: 'mid',
    });
    txt(s, tier, 6.18, y + 0.22, 2.70, 0.46, 15.5, { fontFace: 'Bahnschrift', bold: true, color: C.white, valign: 'mid' });
    txt(s, msg, 8.94, y + 0.22, 3.55, 0.46, 14.5, {
      fontFace: 'Bahnschrift', bold: isFail, color: isFail ? C.crimsonSoft : C.silverDark, valign: 'mid',
    });
  });

  ruleH(s, 5.20, 5.20, 7.48, C.darkRule, 0.9);
  txt(s, 'CONTROLLED REPLACEMENT PAIR  ››', 5.20, 5.36, 7.48, 0.26, 9.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimsonSoft, charSpacing: 1.3,
  });

  box(s, 5.20, 5.74, 3.44, 0.80, { fill: C.darkSurface, border: C.silverDark, lineWidth: 0.9, chamfer: 'diag' });
  txt(s, 'GPT-6.1 Terra  ·  medium', 5.20, 5.76, 3.44, 0.76, 14.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, align: 'center', valign: 'mid',
  });

  txt(s, 'vs.', 8.68, 5.76, 0.56, 0.76, 13, {
    fontFace: 'Bahnschrift', bold: true, color: C.silverDark, align: 'center', valign: 'mid',
  });

  box(s, 9.28, 5.74, 3.40, 0.80, { fill: C.crimson, border: C.crimsonBright, lineWidth: 1.0, chamfer: 'diag' });
  txt(s, 'GPT-6.2 Astra  ·  xhigh', 9.28, 5.76, 3.40, 0.76, 14.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, align: 'center', valign: 'mid',
  });

  s.addNotes(
    'SLIDE 04 — FIRST EMPIRICAL FINDING: QWEN3.5-0.8B COLLAPSE (0:55)\n' +
    '- Page 3 of the course brief suggested prototyping on laptop-scale models like Qwen3.5-0.8B.\n' +
    '- On formal Lean proofs, 0.8B dropped IDs on Tier 1, ignored Mathlib’s closed-set preconnectedness proof on Tier 2 (hallucinating bisection), and collapsed structurally on Tier 3 Tychonoff.\n' +
    '- We document it qualitatively with zero fabricated numbers and run our controlled benchmark on GPT-6.1 Terra (medium) vs GPT-6.2 Astra (xhigh).'
  );
}

// =========================================================================
// SLIDE 05 — QUANTITATIVE BENCHMARK (Alabaster Light Telemetry Studio!)
// =========================================================================
{
  const s = addSlideShell({
    bgImage: null,
    dark: false,
    activeKey: 'DATA',
    num: 5,
    title: 'Terra (medium) vs. Astra (xhigh) — ',
    accentTitle: '6 isolated runs',
    statusPill: 'MEASURED · SUMMARY.JSON',
  });

  // Left: 3 Swiss-chronograph Alabaster/Crimson radial telemetry dials inside white chamfered cards!
  const dials = [
    { y: 1.66, img: R('gauge-gate.png'), val: '3/3', lbl: 'Astra 1st-pass gate', sub: 'Terra: 2/3 → 1-repair' },
    { y: 3.36, img: R('gauge-depth.png'), val: '+92%', lbl: 'Astra v1→v2 depth', sub: 'Terra: +10% avg ops' },
    { y: 5.06, img: R('gauge-coverage.png'), val: '100%', lbl: 'Astra Lean coverage', sub: 'Terra: 87.5% Tier 3' },
  ];
  dials.forEach((d) => {
    box(s, 0.65, d.y, 3.50, 1.50, { fill: C.white, border: C.ruleLight, lineWidth: 0.8, chamfer: 'diag' });
    s.addImage({ path: d.img, x: 0.78, y: d.y + 0.11, w: 1.28, h: 1.28 });
    txt(s, d.val, 0.80, d.y + 0.45, 1.24, 0.56, 19.5, {
      fontFace: 'Bahnschrift', bold: true, color: C.obsidian, align: 'center', valign: 'mid',
    });
    txt(s, d.lbl, 2.20, d.y + 0.34, 1.84, 0.36, 12.5, { fontFace: 'Bahnschrift', bold: true, color: C.obsidian });
    txt(s, d.sub, 2.20, d.y + 0.74, 1.84, 0.44, 10.5, { color: C.mutedLight, lineSpacingMultiple: 1.2 });
  });

  txt(s, 'Outer crimson: Astra (xhigh)  ·  Inner gray: Terra (med)', 0.65, 6.62, 3.80, 0.24, 8.2, {
    fontFace: 'Consolas', color: C.mutedLight,
  });

  // Right: Two ultra-crisp light-mode native PowerPoint charts on pure white chamfered panels!
  box(s, 4.34, 1.66, 4.16, 4.90, { fill: C.white, border: C.ruleLight, lineWidth: 0.8, chamfer: 'one' });
  s.addChart(
    pptx.ChartType.bar,
    [
      { name: 'Terra v1', labels: ['Tier 1', 'Tier 2', 'Tier 3'], values: [t1Terra.initialOperationCount, t2Terra.initialOperationCount, t3Terra.initialOperationCount] },
      { name: 'Terra v2', labels: ['Tier 1', 'Tier 2', 'Tier 3'], values: [t1Terra.revisedOperationCount, t2Terra.revisedOperationCount, t3Terra.revisedOperationCount] },
      { name: 'Astra v1', labels: ['Tier 1', 'Tier 2', 'Tier 3'], values: [t1Astra.initialOperationCount, t2Astra.initialOperationCount, t3Astra.initialOperationCount] },
      { name: 'Astra v2', labels: ['Tier 1', 'Tier 2', 'Tier 3'], values: [t1Astra.revisedOperationCount, t2Astra.revisedOperationCount, t3Astra.revisedOperationCount] },
    ],
    {
      x: 4.44, y: 1.78, w: 3.96, h: 4.66,
      barDir: 'col', barGrouping: 'clustered',
      showTitle: true, title: 'Visual Plan Ops (v1 → v2)',
      titleFontFace: 'Bahnschrift', titleFontSize: 13, titleColor: C.obsidian,
      chartColors: [C.barTerra1, C.barTerra2, C.barAstra1, C.barAstra2],
      showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0',
      dataLabelFontFace: 'Bahnschrift', dataLabelFontSize: 9.5, dataLabelColor: C.obsidian,
      showLegend: true, legendPos: 'b', legendFontFace: 'Segoe UI', legendFontSize: 9.5, legendColor: C.ink,
      catAxisLabelFontFace: 'Bahnschrift', catAxisLabelFontSize: 10.5, catAxisLabelColor: C.obsidian,
      valAxisLabelFontFace: 'Segoe UI', valAxisLabelFontSize: 9.5, valAxisLabelColor: C.mutedLight,
      valAxisMaxVal: 30,
      valGridLine: { color: 'E4E2DE', size: 0.5 }, catGridLine: { style: 'none' },
      catAxisLineShow: true, valAxisLineShow: false,
    }
  );

  box(s, 8.66, 1.66, 4.02, 4.90, { fill: C.white, border: C.ruleLight, lineWidth: 0.8, chamfer: 'one' });
  s.addChart(
    pptx.ChartType.bar,
    [
      { name: 'Terra (med)', labels: ['Maps', 'Claims', 'Steps', 'Probes'], values: [aggTerra.avgCorrespondenceCount, aggTerra.avgClaimCount, aggTerra.avgStepCount, aggTerra.avgProbeCount] },
      { name: 'Astra (xhigh)', labels: ['Maps', 'Claims', 'Steps', 'Probes'], values: [aggAstra.avgCorrespondenceCount, aggAstra.avgClaimCount, aggAstra.avgStepCount, aggAstra.avgProbeCount] },
    ],
    {
      x: 8.76, y: 1.78, w: 3.82, h: 4.66,
      barDir: 'col', barGrouping: 'clustered',
      showTitle: true, title: 'Mean Grounding Depth (v2)',
      titleFontFace: 'Bahnschrift', titleFontSize: 13, titleColor: C.obsidian,
      chartColors: [C.barTerra2, C.barAstra2],
      showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0.0',
      dataLabelFontFace: 'Bahnschrift', dataLabelFontSize: 9.5, dataLabelColor: C.obsidian,
      showLegend: true, legendPos: 'b', legendFontFace: 'Segoe UI', legendFontSize: 9.5, legendColor: C.ink,
      catAxisLabelFontFace: 'Bahnschrift', catAxisLabelFontSize: 10.5, catAxisLabelColor: C.obsidian,
      valAxisLabelFontFace: 'Segoe UI', valAxisLabelFontSize: 9.5, valAxisLabelColor: C.mutedLight,
      valAxisMaxVal: 10,
      valGridLine: { color: 'E4E2DE', size: 0.5 }, catGridLine: { style: 'none' },
      catAxisLineShow: true, valAxisLineShow: false,
    }
  );

  s.addNotes(
    'SLIDE 05 — QUANTITATIVE BENCHMARK RESULTS (1:15)\n' +
    '- Every number is loaded directly from runs/summary.json across 6 isolated runs.\n' +
    '- Left dual-concentric dials compare Astra (outer crimson ring) vs Terra (inner gray ring): 3/3 vs 2/3 first-pass gate, +92% vs +10% self-critique operation growth, and 100% vs 87.5% Tier-3 Lean expression coverage.\n' +
    '- Both charts on the right are live editable native PowerPoint charts showing higher correspondence maps, claims, steps, and probes under extra-high reasoning.'
  );
}

// =========================================================================
// SLIDE 06 — ACTUAL GENERATED SVG WORLDS (Deep Obsidian-Crimson Stage!)
// =========================================================================
{
  const s = addSlideShell({
    bgImage: R('three-s06_dark_stage.jpg'),
    dark: true,
    activeKey: 'OUTPUTS',
    num: 6,
    title: 'Actual SVG outputs — ',
    accentTitle: 'Tier 3 Tychonoff side-by-side',
    statusPill: 'REAL RENDERER OUTPUTS',
  });

  // Left: Real Terra (medium) Tier-3 SVG output (exact 1140x680 ratio 1.6765 -> 5.76" x 3.44")
  const imgW = 5.76, imgH = 3.44;
  box(s, 0.65, 1.62, 5.84, 4.18, { fill: C.darkSurface, border: C.darkRule, lineWidth: 0.9 });
  box(s, 0.65, 1.62, 5.84, 0.05, { fill: C.silverDark });
  txt(s, 'GPT-6.1 TERRA (MEDIUM)  ·  PROJECTION WORKBENCH', 0.82, 1.72, 4.06, 0.26, 9.2, {
    fontFace: 'Bahnschrift', bold: true, color: C.silverDark, charSpacing: 0.8,
  });
  txt(s, '17 ops · 87.5% cov.', 4.92, 1.72, 1.42, 0.26, 9.0, {
    fontFace: 'Consolas', bold: true, color: C.crimsonSoft, align: 'right',
  });
  s.addImage({ path: R('svg-terra-t3.png'), x: 0.69, y: 2.02, w: imgW, h: imgH });
  txt(s, 'Missed expr_product_set · corrupted glyph eval i??(s i)', 0.82, 5.52, 5.50, 0.22, 9.5, {
    color: C.crimsonSoft,
  });

  // Right: Real Astra (xhigh) Tier-3 SVG output
  box(s, 6.84, 1.62, 5.84, 4.18, { fill: C.crimsonDark, border: C.crimsonBright, lineWidth: 1.0 });
  box(s, 6.84, 1.62, 5.84, 0.05, { fill: C.crimsonBright });
  txt(s, 'GPT-6.2 ASTRA (XHIGH)  ·  TWO-SIDED QUERY LEDGER', 7.01, 1.72, 4.06, 0.26, 9.2, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, charSpacing: 0.8,
  });
  txt(s, '26 ops · 100% cov.', 11.12, 1.72, 1.42, 0.26, 9.0, {
    fontFace: 'Consolas', bold: true, color: C.white, align: 'right',
  });
  s.addImage({ path: R('svg-astra-t3.png'), x: 6.88, y: 2.02, w: imgW, h: imgH });
  txt(s, 'Spotless inverse-image math · explicit ∀ i, ∃ a → choose → hx jump', 7.01, 5.52, 5.50, 0.22, 9.5, {
    color: C.white,
  });

  // Bottom 3 crisp WHITE chamfered tiles summarizing all 6 non-templated worlds (square left edge aligns with stripe!)
  const strips = [
    ['01 · SETS', 'Desk (11) → Library catalogue (24)'],
    ['02 · IVT', 'Park (16) → Double-entry register (25)'],
    ['03 · TYCHONOFF', 'Workbench (17) → Query ledger (26)'],
  ];
  strips.forEach(([k, v], i) => {
    const x = 0.65 + i * 4.10;
    box(s, x, 6.00, 3.83, 0.68, { fill: C.white, chamfer: 'one' });
    box(s, x, 6.00, 0.08, 0.68, { fill: i === 2 ? C.crimson : C.obsidian });
    txt(s, k, x + 0.20, 6.08, 3.48, 0.22, 8.5, { fontFace: 'Bahnschrift', bold: true, color: C.crimson, charSpacing: 1.0 });
    txt(s, v, x + 0.20, 6.32, 3.48, 0.26, 10.5, { bold: true, color: C.obsidian });
  });

  s.addNotes(
    'SLIDE 06 — ACTUAL GENERATED SVG WORLDS SIDE-BY-SIDE (1:15)\n' +
    '- Unedited outputs from frontend/svg_renderer.js on Tier 3 Tychonoff.\n' +
    '- Left: Terra (medium) stays at high-level prose boxes, drops expr_product_set (87.5% coverage), and emits corrupted glyph eval i??(s i).\n' +
    '- Right: Astra (xhigh) builds a coordinate ledger explicitly proving P ⊆ Cᵢ, inverse-image pushforward A ∈ gᵢ ⇔ evalᵢ⁻¹(A) ∈ f, and the exact ∀i, ∃a → choose → ∀i quantifier jump.\n' +
    '- Bottom strip confirms all 6 isolated runs generated 6 completely distinct worlds — proving our open-world contract avoids rigid templates.'
  );
}

// =========================================================================
// SLIDE 07 — FORMAL 2-PAGE PAPER OUTPUTS (Alabaster + Deep Crimson Vertical Slab!)
// =========================================================================
{
  const s = addSlideShell({
    bgImage: null,
    dark: false,
    activeKey: 'PAPERS',
    num: 7,
    title: 'Lean 4 code → ',
    accentTitle: 'monochrome 2-page LaTeX PDFs',
    statusPill: '6 / 6 VERIFIED ≤ 2 PP',
  });

  // Left: Chamfered Deep Crimson vertical monolith slab (single top-right chamfer keeps bottom-left square & clear!)
  box(s, 0.65, 1.62, 3.74, 5.04, { fill: C.crimsonDark, chamfer: 'one' });
  box(s, 0.65, 1.62, 0.09, 5.04, { fill: C.crimsonBright });

  txt(s, '9 lines', 0.94, 1.88, 3.16, 0.66, 36, { fontFace: 'Bahnschrift', bold: true, color: C.white });
  txt(s, 'Mathlib4 Lean 4 source', 0.94, 2.54, 3.16, 0.28, 10.5, { fontFace: 'Consolas', color: C.crimsonSoft });

  arrowV(s, 1.52, 2.94, 3.48, C.white, 2.0);

  txt(s, '2 pp', 0.94, 3.56, 3.16, 0.96, 54, { fontFace: 'Bahnschrift', bold: true, color: C.white });
  txt(s, '6 / 6 PDFs verified ≤ 2 pp', 0.94, 4.54, 3.16, 0.32, 12.5, { fontFace: 'Bahnschrift', bold: true, color: C.crimsonSoft });

  ruleH(s, 0.94, 4.98, 3.12, C.crimsonBright, 0.8);
  txt(s, 'Computer Modern · KaTeX\nTheorem · Proof · Remarks\nBooktabs Lean alignment\nPure black-and-white print', 0.94, 5.14, 3.16, 1.38, 11.5, {
    color: C.white, lineSpacingMultiple: 1.40,
  });

  // Right: Real monochrome Computer Modern 2-page Tychonoff spread with soft gallery shadows (ratio 0.7279)
  const cardH = 5.14, cardW = 3.74;
  s.addImage({ path: R('paper-gallery-p1.png'), x: 4.80, y: 1.52, w: cardW, h: cardH });
  s.addImage({ path: R('paper-gallery-p2.png'), x: 8.86, y: 1.52, w: cardW, h: cardH });

  txt(s, 'PAGE 1  ·  THEOREM, LEMMA & PROOF', 4.80, 6.64, cardW, 0.24, 9.0, {
    fontFace: 'Bahnschrift', bold: true, color: C.mutedLight, align: 'center', charSpacing: 1.0,
  });
  txt(s, 'PAGE 2  ·  REMARKS, LEAN TABLE & REFS', 8.86, 6.64, cardW, 0.24, 9.0, {
    fontFace: 'Bahnschrift', bold: true, color: C.mutedLight, align: 'center', charSpacing: 1.0,
  });

  s.addNotes(
    'SLIDE 07 — FORMAL 2-PAGE MONOCHROME ACADEMIC PAPERS (1:00)\n' +
    '- New deliverable built after October: a dedicated formal manuscript pipeline for mathematicians who prefer crisp academic prose over diagrams.\n' +
    '- Both Terra and Astra authored standalone manuscripts across all 3 tiers; our offline KaTeX Computer Modern compiler builds pure black-and-white A4 PDFs verified strictly <= 2 pages via PyMuPDF (6/6 passing).\n' +
    '- Real pages shown here: Abstract, Preliminaries, italicized Theorem 1 & Lemma 1, continuous Proof with tombstone, formal counterexample Remarks (box topology on R^N), booktabs Lean line alignment, and references.'
  );
}

// =========================================================================
// SLIDE 08 — VALIDATOR CATCH EVIDENCE & BOUNDARIES (Obsidian + Crimson Ridge + 4 White Cards!)
// =========================================================================
{
  const s = addSlideShell({
    bgImage: R('three-s10_horizon.jpg'),
    dark: true,
    activeKey: 'LIMITS',
    num: 8,
    title: 'Validator evidence & ',
    accentTitle: 'observed boundaries',
    statusPill: 'MEASURED FAULT RECOVERY',
  });

  // Top half over glowing crimson wireframe horizon: REAL Tier-1 gate catch + 4 ToolRequests
  txt(s, 'MEASURED GATE CATCH  ·  TIER 1 (GPT-6.1 TERRA MEDIUM)', 0.65, 1.62, 8.20, 0.26, 9.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimsonSoft, charSpacing: 1.2,
  });

  const flow = [
    { x: 0.65, w: 3.12, fill: C.crimsonDark, bdr: C.crimsonBright, k: 'RAW v1 / v2 DRAFT', t: '6 × UNKNOWN_PROBE_PROOF_REF', s: 'Emitted plural proofRefs' },
    { x: 4.18, w: 2.62, fill: C.darkSurface, bdr: C.silverDark, k: 'VALIDATOR GATE', t: 'Blocked from render', s: 'Raw errors kept in JSON' },
    { x: 7.21, w: 2.52, fill: C.white, bdr: C.white, k: '1-STEP REPAIR', t: '0 errors · 100% cov.', s: 'Stored in repairedDraft', light: true },
  ];
  flow.forEach((f, i) => {
    box(s, f.x, 1.98, f.w, 1.32, { fill: f.fill, border: f.bdr, lineWidth: 0.9, chamfer: 'diag' });
    txt(s, f.k, f.x + 0.16, 2.12, f.w - 0.32, 0.24, 8.5, {
      fontFace: 'Bahnschrift', bold: true, color: f.light ? C.crimson : C.crimsonSoft, charSpacing: 1.0,
    });
    txt(s, f.t, f.x + 0.16, 2.42, f.w - 0.32, 0.36, 12.8, {
      fontFace: i === 0 ? 'Consolas' : 'Bahnschrift', bold: true, color: f.light ? C.obsidian : C.white,
    });
    txt(s, f.s, f.x + 0.16, 2.86, f.w - 0.32, 0.30, 10.5, { color: f.light ? C.mutedLight : C.silverDark });
    if (i < 2) arrowH(s, f.x + f.w + 0.08, 2.64, flow[i + 1].x - 0.08, C.white, 1.5);
  });

  // Right compact telemetry tile: 4 ToolRequests preserved
  box(s, 10.04, 1.98, 2.64, 1.32, { fill: C.crimson, border: C.crimsonBright, lineWidth: 0.9, chamfer: 'diag' });
  txt(s, '4', 10.24, 2.08, 0.74, 0.72, 38, { fontFace: 'Bahnschrift', bold: true, color: C.white });
  txt(s, 'ToolRequests\nlogged', 10.98, 2.18, 1.56, 0.60, 12.0, { fontFace: 'Bahnschrift', bold: true, color: C.white, lineSpacingMultiple: 1.15 });
  txt(s, 'Capability gaps saved\noutside 8 v1 SVG tools', 10.24, 2.84, 2.30, 0.40, 9.5, { color: C.crimsonPale, lineSpacingMultiple: 1.15 });

  // Bottom half: 4 crisp WHITE CHAMFERED CARDS over deep obsidian (mirroring reference contrast!)
  ruleH(s, 0.65, 3.84, 12.03, C.darkRule, 0.85);
  txt(s, 'OBSERVED TECHNICAL BOUNDARIES', 0.65, 4.02, 8.0, 0.26, 9.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.silverDark, charSpacing: 1.3,
  });

  const lims = [
    ['01 · Pinned Mathlib4', 'Verbatim c2eaf80 JSON\nLive Lean InfoTree is next'],
    ['02 · Gate ≠ Proof Check', 'Checks IDs, scopes & bounds\nProse needs math review'],
    ['03 · 0.8B Floor', 'Tiny models fail Tier 2–3\nReasoning drives +92% ops'],
    ['04 · Study Protocol', 'Technical & PDF checks done\n0–6 rubric ready for report'],
  ];
  lims.forEach(([head, sub], i) => {
    const x = 0.65 + i * 3.06;
    box(s, x, 4.46, 2.85, 2.08, { fill: C.white, chamfer: 'diag' });
    box(s, x, 4.46, 0.66, 0.06, { fill: C.crimson });
    txt(s, head, x + 0.18, 4.68, 2.50, 0.38, 14.5, { fontFace: 'Bahnschrift', bold: true, color: C.obsidian });
    txt(s, sub, x + 0.18, 5.18, 2.50, 1.12, 11.2, { color: C.ink, lineSpacingMultiple: 1.42 });
  });

  s.addNotes(
    'SLIDE 08 — VALIDATOR EVIDENCE & OBSERVED BOUNDARIES (1:00)\n' +
    '- Top row shows real measured safety gating: on Tier 1, Terra emitted plural proofRefs on 6 probe options. Our validator blocked rendering, preserved all 6 raw UNKNOWN_PROBE_PROOF_REF errors in JSON, and recovered cleanly via 1 bounded repair step.\n' +
    '- Across the 6 runs we also captured 4 ToolRequests where models asked for richer visuals outside our 8 v1 SVG primitives.\n' +
    '- Bottom row states four concrete technical boundaries grounded in our implementation — no placeholders or unverified claims.'
  );
}

// =========================================================================
// SLIDE 09 — SOURCES & AI DISCLOSURE (Alabaster + Deep Crimson Closing Strip!)
// =========================================================================
{
  const s = addSlideShell({
    bgImage: null,
    dark: false,
    activeKey: 'SOURCES',
    num: 9,
    title: 'Implementation sources & ',
    accentTitle: 'Generative AI disclosure',
    statusPill: 'DEC 23 FINAL REPORT',
  });

  // Left crisp white chamfered panel (single top-right bevel keeps left accent bar 100% flush!)
  box(s, 0.65, 1.66, 5.74, 3.92, { fill: C.white, border: C.ruleLight, lineWidth: 0.85, chamfer: 'one' });
  box(s, 0.65, 1.66, 0.08, 3.92, { fill: C.obsidian });
  txt(s, 'IMPLEMENTATION & BENCHMARK SOURCES', 0.92, 1.84, 5.20, 0.26, 9.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimson, charSpacing: 1.2,
  });

  const refs = [
    ['[01] Mathlib4 c2eaf80 (verbatim Lean 4)', REFS.mathlib],
    ['[02] Paperproof (proof tree baseline)', REFS.paperproof],
    ['[03] ProofWidgets4 (Lean UI target)', REFS.proofwidgets],
    ['[04] LeanTutor (2025, proof tutoring)', REFS.leantutor],
    ['[05] KaTeX Computer Modern (offline PDF)', REFS.katex],
    ['[06] Three.js WebGL (3D math sculptures)', REFS.threejs],
  ];
  refs.forEach(([label, url], i) => {
    txt(s, label, 0.92, 2.24 + i * 0.44, 5.20, 0.34, 11.2, {
      color: C.obsidian, bold: i === 0, hyperlink: { url },
    });
  });
  ruleH(s, 0.92, 4.96, 5.16, C.ruleLight, 0.7);
  txt(s, 'Core CST & pedagogy literature (Shneiderman, Nakakoji, Gentner, Ainsworth, ProTeGi, TextGrad) as cited in the Oct 26 proposal.', 0.92, 5.06, 5.16, 0.44, 9.2, {
    italic: true, color: C.mutedLight, lineSpacingMultiple: 1.22,
  });

  // Right crisp white chamfered panel: Transparent Generative AI Disclosure
  box(s, 6.64, 1.66, 6.04, 3.92, { fill: C.white, border: C.ruleLight, lineWidth: 0.85, chamfer: 'one' });
  box(s, 6.64, 1.66, 0.08, 3.92, { fill: C.crimson });
  txt(s, 'GENERATIVE AI DISCLOSURE', 6.92, 1.84, 5.50, 0.26, 9.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.obsidian, charSpacing: 1.2,
  });

  const roles = [
    ['Subject Models', 'GPT-6.2 Astra (xhigh) · GPT-6.1 Terra (medium)\n6 isolated visual runs + 6 formal manuscripts'],
    ['Failed Baseline', 'Qwen3.5-0.8B (course brief p. 3)\nDisqualified qualitatively · zero fake scores'],
    ['Build, 3D & Slides', 'Gemini 4 Neon · Codex (Oct proposal)\nStudio, PDF compiler, Three.js 3D & slides'],
  ];
  roles.forEach(([role, detail], i) => {
    const y = 2.26 + i * 1.04;
    ruleH(s, 6.92, y, 5.50, C.ruleLight, 0.7);
    txt(s, role, 6.92, y + 0.14, 1.68, 0.36, 12.0, { fontFace: 'Bahnschrift', bold: true, color: C.crimson });
    txt(s, detail, 8.70, y + 0.12, 3.74, 0.78, 11.0, { color: C.ink, lineSpacingMultiple: 1.24 });
  });

  // Bottom full-width chamfered deep-crimson scientific integrity bar (ZERO live-demo references!)
  box(s, 0.65, 5.88, 12.03, 0.72, { fill: C.crimsonDark, chamfer: 'one' });
  box(s, 0.65, 5.88, 0.10, 0.72, { fill: C.crimsonBright });
  txt(s, 'Verbatim Mathlib4 c2eaf80   ·   Measured runs/summary.json   ·   6 verified ≤ 2 pp PDFs   ·   7/7 automated tests passing', 0.96, 6.04, 11.46, 0.40, 11.2, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, valign: 'mid', charSpacing: 0.4,
  });

  s.addNotes(
    'SLIDE 09 — SOURCES & GENERATIVE AI DISCLOSURE\n' +
    '- Left: implementation and benchmark resources new since October (with an explicit pointer to the Oct 26 proposal for foundational CST/pedagogy citations so nothing is repeated redundantly).\n' +
    '- Right: transparent Generative AI role declaration separating experimental subject models, the disqualified 0.8B baseline, and engineering/3D/slide assistance.\n' +
    '- Invite questions on the benchmark methodology, validator safety gating, or compiled 2-page formal proofs.'
  );
}

const outPath = path.join(__dirname, 'proof-explanation-studio-demo-results.pptx');
pptx.writeFile({ fileName: outPath }).then(() => {
  console.log('Wrote 9-slide Alabaster/Obsidian/Crimson deck:', outPath);
});
