/**
 * Clean Presenter-Aid Version of the 10-Slide Demo & Results Deck
 * Saves to proof-explanation-studio-demo-results-clean.pptx (leaving the original deck intact).
 * Removes trivial micro-bubbles, top nav clutter, and tiny status pills while preserving
 * every integrated figure, 3D LLM visual, native chart, zoomed Studio/SVG spotlight, and 2-pp PDF.
 */
const pptxgen = require('pptxgenjs');
const fs = require('node:fs');
const path = require('node:path');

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
const TOTAL_SLIDES = 11;

const pptx = new pptxgen();
pptx.layout = 'LAYOUT_WIDE'; // 13.333" x 7.5"
pptx.title = 'Proof Explanation Studio — Clean Presenter Aid';
pptx.author = '4036GENAIY Research Project Team';
pptx.subject = 'Clean Presenter-Aid Edition · Alabaster, Obsidian & Deep Lacquer Crimson';
pptx.lang = 'en-GB';
pptx.theme = { headFontFace: 'Bahnschrift', bodyFontFace: 'Segoe UI', lang: 'en-GB' };

const S = pptx.ShapeType;

const C = {
  alabaster: 'EFEFED',
  white: 'FFFFFF',
  stone: 'E2E0DC',
  ruleLight: 'D0CECA',
  obsidian: '0E0D0F',
  ink: '222024',
  mutedLight: '5A565B',
  darkSurface: '161114',
  darkCode: '120E10',
  darkRule: '3D1E22',
  crimson: '8C161B',
  crimsonDark: '5B0D11',
  crimsonBright: 'C4252B',
  crimsonSoft: 'ECA6AA',
  crimsonPale: 'F5E2E3',
  barTerra1: 'C8C5C1',
  barTerra2: '6E6B70',
  barAstra1: 'BC6E72',
  barAstra2: '9E181E',
  silverDark: 'C2BABD',
};

const REFS = {
  mathlib: 'https://github.com/leanprover-community/mathlib4/tree/c2eaf807294d861704d89fbb9b72dba704741f0a',
  paperproof: 'https://github.com/Paper-Proof/paperproof',
  proofwidgets: 'https://github.com/leanprover-community/ProofWidgets4',
  leantutor: 'https://arxiv.org/abs/2506.08321',
  katex: 'https://katex.org/',
  threejs: 'https://threejs.org/',
};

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
    lineSpacingMultiple: opts.lineSpacingMultiple || 1.16,
    paraSpaceAfter: opts.paraSpaceAfter !== undefined ? opts.paraSpaceAfter : 0,
    hyperlink: opts.hyperlink,
  });
}

function ruleH(slide, x, y, w, color = C.ruleLight, width = 0.9) {
  slide.addShape(S.line, { x, y, w, h: 0, line: { color, width } });
}

function ruleV(slide, x, y, h, color = C.ruleLight, width = 0.9) {
  slide.addShape(S.line, { x, y, w: 0, h, line: { color, width } });
}

function arrowH(slide, x1, y, x2, color = C.crimson, width = 1.8) {
  slide.addShape(S.line, {
    x: x1, y, w: Math.max(0.05, x2 - x1), h: 0,
    line: { color, width, endArrowType: 'triangle' },
  });
}

function arrowV(slide, x, y1, y2, color = C.white, width = 1.8) {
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
    ? { color: opts.border, width: opts.lineWidth || 0.85 }
    : { color: fillColor, width: 0 };
  slide.addShape(shapeType, { x, y, w, h, fill: fillObj, line: lineObj });
}

function dot(slide, cx, cy, d, fill = C.crimson) {
  slide.addShape(S.ellipse, {
    x: cx - d / 2, y: cy - d / 2, w: d, h: d,
    fill: { color: fill },
    line: { color: fill, width: 0 },
  });
}

// Ultra-clean perimeter chrome: zero micro-pills, zero 10-item 7pt nav bar, zero boxes!
function addCleanChrome(slide, { num, dark = false }) {
  const accentEdge = dark ? C.crimsonBright : C.crimson;
  const footerTxt = dark ? C.silverDark : C.mutedLight;
  const numTxt = dark ? C.white : C.obsidian;

  // Signature crimson edge tabs (keeps the exact aesthetic without visual noise)
  box(slide, 0, 0.38, 0.14, 0.56, { fill: accentEdge });
  box(slide, 12.64, 6.84, 0.16, 0.66, { fill: accentEdge });

  // Quiet borderless footer
  txt(slide, 'Proof Explanation Studio  ·  4036GENAIY', 0.65, 7.00, 4.20, 0.28, 9.8, {
    fontFace: 'Bahnschrift', color: footerTxt, valign: 'mid',
  });
  txt(slide, `${String(num).padStart(2, '0')} / ${String(TOTAL_SLIDES).padStart(2, '0')}`, 11.40, 6.98, 1.06, 0.30, 10.5, {
    fontFace: 'Bahnschrift', bold: true, color: numTxt, align: 'right', valign: 'mid', charSpacing: 0.8,
  });
}

function addCleanSlide({ bgImage = null, dark = false, num, title, accentTitle = null }) {
  const slide = pptx.addSlide();
  slide.background = { color: dark ? C.obsidian : C.alabaster };
  if (bgImage) {
    slide.addImage({ path: bgImage, x: 0, y: 0, w: 13.333, h: 7.5 });
  }
  addCleanChrome(slide, { num, dark });

  const mainCol = dark ? C.white : C.obsidian;
  const accCol = dark ? C.crimsonSoft : C.crimson;
  if (accentTitle) {
    slide.addText(
      [
        { text: title, options: { fontFace: 'Bahnschrift', fontSize: 27, bold: true, color: mainCol } },
        { text: accentTitle, options: { fontFace: 'Bahnschrift', fontSize: 27, bold: true, color: accCol } },
      ],
      { x: 0.65, y: 0.36, w: 12.03, h: 0.58, margin: 0, valign: 'mid' }
    );
  } else {
    txt(slide, title, 0.65, 0.36, 12.03, 0.58, 27, {
      fontFace: 'Bahnschrift', bold: true, color: mainCol, valign: 'mid',
    });
  }
  return slide;
}

// =========================================================================
// SLIDE 01 — COVER (Zero micro-pills, giant 3D LLM hero, crisp typography)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.alabaster };

  // Enlarged unobstructed 3D LLM Token -> Attention -> Gate -> PDF visual (ratio 1600/1400 = 1.14286)
  const pX = 5.92, pY = 0.68, pW = 6.76, pH = 5.915;
  box(s, pX - 0.05, pY - 0.05, pW + 0.10, pH + 0.10, { fill: C.crimsonDark });
  box(s, pX - 0.05, pY - 0.05, 1.80, 0.06, { fill: C.crimsonBright });
  s.addImage({ path: R('three-llm_cover_pipeline.jpg'), x: pX, y: pY, w: pW, h: pH });

  addCleanChrome(s, { num: 1, dark: false });

  txt(s, 'PROOF', 0.65, 1.14, 5.05, 1.06, 56, {
    fontFace: 'Bahnschrift', bold: true, color: C.obsidian, charSpacing: 1.1,
  });
  txt(s, 'EXPLANATION', 0.65, 2.12, 5.10, 0.84, 42, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimson, charSpacing: 0.8,
  });
  txt(s, 'STUDIO', 0.65, 2.90, 5.05, 1.06, 56, {
    fontFace: 'Bahnschrift', bold: true, color: C.obsidian, charSpacing: 1.1,
  });

  ruleH(s, 0.65, 4.10, 4.70, C.crimson, 1.8);
  txt(s, 'LLM-grounded Lean 4 proof explanation', 0.65, 4.30, 5.00, 0.38, 15.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.obsidian,
  });
  txt(s, 'GPT-6.1 Terra (medium)  vs.  GPT-6.2 Astra (xhigh)\n3 Mathlib4 proofs  ·  6 runs  ·  6 two-page PDFs', 0.65, 4.78, 5.05, 0.78, 13.0, {
    color: C.mutedLight, lineSpacingMultiple: 1.42,
  });

  s.addNotes(
    'SLIDE 01 — OPENING (0:35)\n' +
    '- The 3D diagram summarizes our architecture: verbatim Lean 4 tokens enter an LLM Propose-Assess-Revise loop, pass through a deterministic validator gate, and output both an interactive SVG world and a 2-page monochrome LaTeX PDF.\n' +
    '- Today we present our built prototype, baseline disqualification, controlled reasoning benchmark, real outputs, guardrails, and small-N human evaluation plan.'
  );
}

// =========================================================================
// SLIDE 02 — HOW THE LLM PIPELINE GROUNDS EVERY TOKEN (Vector-Sharp, Giant & Legible!)
// Rebuilt with crisp native vector Lean 4 code + grounded IDs -> compiled Theorem 1 & Lemma 1
// (zero blurry miniature browser screenshots!)
// =========================================================================
{
  const s = addCleanSlide({
    bgImage: R('three-llm_dark_grid.jpg'),
    dark: true,
    num: 2,
    title: 'How the LLM pipeline ',
    accentTitle: 'grounds every token',
  });

  // Clean borderless 4-stage horizontal LLM loop (BIG 14pt labels)
  const stages = [
    ['01', 'Lean 4 Tokens'],
    ['02', 'LLM Critique'],
    ['03', 'Validator Gate'],
    ['04', 'SVG & 2-pp PDF'],
  ];
  stages.forEach(([num, lbl], i) => {
    const sx = 0.65 + i * 3.12;
    const sw = 2.66;
    ruleH(s, sx, 1.16, sw, i === 1 || i === 2 ? C.crimsonBright : C.silverDark, 2.2);
    s.addText(
      [
        { text: `${num}  `, options: { fontFace: 'Bahnschrift', fontSize: 13.5, bold: true, color: C.crimsonSoft } },
        { text: lbl, options: { fontFace: 'Bahnschrift', fontSize: 14.0, bold: true, color: C.white } },
      ],
      { x: sx, y: 1.26, w: sw, h: 0.38, margin: 0, valign: 'mid' }
    );
    if (i < 3) arrowH(s, sx + sw + 0.08, 1.45, sx + 3.12 - 0.08, C.crimsonBright, 1.7);
  });

  // LEFT CARD: Crisp Native Verbatim Lean 4 Source + Grounded ProofRecord IDs (100% readable!)
  const lX = 0.65, lY = 2.04, lW = 4.92, lH = 4.60;
  box(s, lX, lY, lW, lH, { fill: C.white, border: C.ruleLight, lineWidth: 0.9 });
  box(s, lX, lY, lW, 0.07, { fill: C.obsidian });

  txt(s, 'Lean 4 Formal Source', lX + 0.24, lY + 0.22, 3.00, 0.34, 15.0, {
    fontFace: 'Bahnschrift', bold: true, color: C.obsidian,
  });
  txt(s, 'Mathlib4 c2eaf80', lX + 3.16, lY + 0.26, 1.52, 0.28, 10.5, {
    fontFace: 'Consolas', color: C.mutedLight, align: 'right',
  });

  // Verbatim Lean 4 block (BIG 12pt Consolas!)
  box(s, lX + 0.24, lY + 0.68, lW - 0.48, 1.24, { fill: C.alabaster, border: C.ruleLight, lineWidth: 0.8 });
  box(s, lX + 0.24, lY + 0.68, 0.08, 1.24, { fill: C.obsidian });
  txt(s, '118  theorem compl_union (s t : Set α) :\n       (s ∪ t)ᶜ = sᶜ ∩ tᶜ :=\n119    compl_sup', lX + 0.44, lY + 0.80, lW - 0.78, 1.00, 11.8, {
    fontFace: 'Consolas', bold: true, color: C.obsidian, lineSpacingMultiple: 1.32,
  });

  txt(s, 'Grounded ProofRecord IDs', lX + 0.24, lY + 2.14, lW - 0.48, 0.32, 13.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimson,
  });

  const ids = [
    ['expr_lhs', '(s ∪ t)ᶜ', false],
    ['ev_2_compl_sup', 'opaque compression', true],
    ['proofHash', 'SHA-256 locked ✓', false],
  ];
  ids.forEach(([key, val, accent], i) => {
    const iy = lY + 2.58 + i * 0.62;
    box(s, lX + 0.24, iy, lW - 0.48, 0.48, {
      fill: accent ? C.white : C.alabaster,
      border: accent ? C.crimson : C.ruleLight,
      lineWidth: accent ? 1.2 : 0.8,
    });
    if (accent) box(s, lX + 0.24, iy, 0.07, 0.48, { fill: C.crimson });
    txt(s, key, lX + 0.40, iy, 2.10, 0.48, 11.5, {
      fontFace: 'Consolas', bold: true, color: accent ? C.crimson : C.obsidian, valign: 'mid',
    });
    txt(s, val, lX + 2.50, iy, 2.04, 0.48, 11.0, {
      fontFace: 'Segoe UI', bold: accent, color: accent ? C.crimson : C.mutedLight, align: 'right', valign: 'mid',
    });
  });

  // CENTER CLEAN BRIDGE
  txt(s, 'SHA-256 &\nID-bound', 5.66, 3.60, 1.54, 0.68, 13.0, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimsonSoft, align: 'center', lineSpacingMultiple: 1.2,
  });
  arrowH(s, 5.74, 4.44, 7.12, C.crimsonBright, 2.2);

  // RIGHT CARD: Crisp Native Monochrome Paper Output Stage (100% readable serif!)
  const rX = 7.22, rY = 2.04, rW = 5.46, rH = 4.60;
  box(s, rX, rY, rW, rH, { fill: C.white, border: C.crimsonBright, lineWidth: 1.1 });
  box(s, rX, rY, rW, 0.07, { fill: C.crimsonBright });

  // Clean model/mode header strip
  box(s, rX + 0.24, rY + 0.22, 2.22, 0.36, { fill: C.crimson });
  txt(s, 'GPT-6.2 Astra (xhigh)', rX + 0.24, rY + 0.22, 2.22, 0.36, 10.8, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, align: 'center', valign: 'mid',
  });
  box(s, rX + 2.60, rY + 0.22, 2.62, 0.36, { fill: C.obsidian });
  txt(s, 'Formal Paper (2 pp)  |  SVG', rX + 2.60, rY + 0.22, 2.62, 0.36, 10.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, align: 'center', valign: 'mid',
  });

  // Monochrome LaTeX-style Theorem 1 + Lemma 1 excerpt (BIG 13pt Georgia serif!)
  ruleH(s, rX + 0.24, rY + 0.74, rW - 0.48, C.ruleLight, 0.85);
  txt(s, 'The Complement of a Union', rX + 0.24, rY + 0.86, rW - 0.48, 0.42, 17.5, {
    fontFace: 'Georgia', bold: true, color: C.obsidian, align: 'center',
  });

  s.addText(
    [
      { text: 'Theorem 1 ', options: { fontFace: 'Georgia', fontSize: 13.0, bold: true, color: C.obsidian } },
      { text: '(Mathlib4, Set.compl_union). ', options: { fontFace: 'Georgia', fontSize: 12.2, color: C.mutedLight } },
      { text: 'For every type α and subsets s, t of α:', options: { fontFace: 'Georgia', fontSize: 12.8, italic: true, color: C.obsidian } },
    ],
    { x: rX + 0.28, y: rY + 1.44, w: rW - 0.56, h: 0.60, margin: 0, lineSpacingMultiple: 1.26 }
  );
  txt(s, '(s ∪ t)ᶜ  =  sᶜ ∩ tᶜ', rX + 0.28, rY + 2.08, rW - 0.56, 0.42, 16.0, {
    fontFace: 'Georgia', bold: true, color: C.crimson, align: 'center', valign: 'mid',
  });

  s.addText(
    [
      { text: 'Lemma 1 ', options: { fontFace: 'Georgia', fontSize: 13.0, bold: true, color: C.obsidian } },
      { text: '(Negation of a disjunction). ', options: { fontFace: 'Georgia', fontSize: 12.2, color: C.mutedLight } },
      { text: 'For any propositions P and Q:', options: { fontFace: 'Georgia', fontSize: 12.8, italic: true, color: C.obsidian } },
    ],
    { x: rX + 0.28, y: rY + 2.66, w: rW - 0.56, h: 0.60, margin: 0, lineSpacingMultiple: 1.26 }
  );
  txt(s, '¬(P ∨ Q)  ⟺  (¬P ∧ ¬Q)', rX + 0.28, rY + 3.30, rW - 0.56, 0.42, 15.5, {
    fontFace: 'Georgia', bold: true, color: C.obsidian, align: 'center', valign: 'mid',
  });

  ruleH(s, rX + 0.24, rY + 3.90, rW - 0.48, C.ruleLight, 0.8);
  txt(s, 'Unpacks compl_sup via pointwise membership · ≤ 2 pp A4  □', rX + 0.28, rY + 4.02, rW - 0.56, 0.44, 11.2, {
    fontFace: 'Georgia', italic: true, color: C.mutedLight, valign: 'mid',
  });

  s.addNotes(
    'SLIDE 02 — HOW THE LLM PIPELINE GROUNDS EVERY TOKEN (1:00)\n' +
    '- Four stages: pinned SHA-256 Mathlib4 tokens enter a Propose-Assess-Revise LLM loop, pass through our deterministic JSON validator gate, and output both declarative SVG and compiled 2-page monochrome LaTeX PDFs.\n' +
    '- Left shows the actual verbatim Lean 4 declaration and ProofRecord IDs (including the opaque compression flag on compl_sup); right shows Astra’s actual grounded Theorem 1 and Lemma 1 output compiled by our zero-dependency Python Studio (7/7 tests passing).'
  );
}

// =========================================================================
// SLIDE 03 — THREE LEAN 4 BENCHMARKS (Huge 3D visuals, ONLY 3 clean lines below!)
// =========================================================================
{
  const s = addCleanSlide({
    dark: false,
    num: 3,
    title: 'Three Lean 4 benchmarks: ',
    accentTitle: 'rising reasoning depth',
  });

  const tiers = [
    {
      num: '01', lines: '2 lines', hero: false,
      title: 'De Morgan',
      img: R('three-llm_tier1_macro.jpg'),
      challenge: 'Unpack 1-word macro',
      meta: 'Set.compl_union  ·  Undergrad',
    },
    {
      num: '02', lines: '8 lines', hero: false,
      title: 'Preconnected IVT',
      img: R('three-llm_tier2_cover.jpg'),
      challenge: 'Resist bisection prior',
      meta: 'intermediate_value_univ₂  ·  College',
    },
    {
      num: '03', lines: '9 lines', hero: true,
      title: 'Tychonoff',
      img: R('three-llm_tier3_choice.jpg'),
      challenge: 'Bridge ∀i, ∃a → choose',
      meta: 'isCompact_pi_infinite  ·  Faculty',
    },
  ];

  tiers.forEach((tr, i) => {
    const x = 0.65 + i * 4.055;
    const cardW = 3.92;
    const imgW = 3.92, imgH = 2.576; // exact 1400x920 ratio

    box(s, x, 1.18, cardW, 5.48, {
      fill: tr.hero ? C.crimsonDark : C.white,
      border: tr.hero ? C.crimsonDark : C.ruleLight,
      lineWidth: 0.9,
    });
    box(s, x, 1.18, cardW, 0.06, { fill: tr.hero ? C.crimsonBright : C.obsidian });

    // Full-bleed unobstructed 3D LLM mathematical visual
    s.addImage({ path: tr.img, x, y: 1.24, w: imgW, h: imgH });

    // ONLY 3 big, effortless presenter-aid lines below each visual!
    txt(s, `${tr.num} · ${tr.title}`, x + 0.20, 4.02, 2.66, 0.42, 18.5, {
      fontFace: 'Bahnschrift', bold: true, color: tr.hero ? C.white : C.obsidian,
    });
    txt(s, tr.lines, x + 2.86, 4.10, 0.86, 0.30, 12.0, {
      fontFace: 'Consolas', bold: true, color: tr.hero ? C.crimsonSoft : C.crimson, align: 'right',
    });

    ruleH(s, x + 0.20, 4.56, cardW - 0.40, tr.hero ? C.crimsonBright : C.ruleLight, 0.9);

    txt(s, tr.challenge, x + 0.20, 4.76, cardW - 0.40, 0.42, 15.5, {
      fontFace: 'Bahnschrift', bold: true, color: tr.hero ? C.white : C.crimson,
    });
    txt(s, tr.meta, x + 0.20, 5.40, cardW - 0.40, 0.34, 12.0, {
      color: tr.hero ? C.silverDark : C.mutedLight,
    });
  });

  s.addNotes(
    'SLIDE 03 — THREE LEAN 4 BENCHMARKS (0:55)\n' +
    '- All three verbatim Mathlib4 theorems are under 10 lines so reading length stays short while the LLM reasoning demand jumps sharply.\n' +
    '- Tier 1 tests unpacking a 1-word opaque macro (compl_sup). Tier 2 tests resisting textbook bisection priors to explain Mathlib’s closed-cover intersection. Tier 3 tests tracking coordinate ultrafilters to Classical.choose.'
  );
}

// =========================================================================
// SLIDE 04 — WHY QWEN3.5-0.8B FAILS (Huge, scannable contrast — zero box clutter!)
// =========================================================================
{
  const s = addCleanSlide({
    bgImage: R('three-llm_dark_grid.jpg'),
    dark: true,
    num: 4,
    title: 'Why Qwen3.5-0.8B fails: ',
    accentTitle: 'textbook prior hijack',
  });

  // Top half: Giant 0.8B anchor + 3 clean hairline-separated failure points (BIG 14.5pt font!)
  txt(s, '0.8B', 0.65, 1.32, 3.30, 1.18, 66, { fontFace: 'Bahnschrift', bold: true, color: C.white });
  txt(s, 'Qwen3.5-0.8B · Disqualified', 0.65, 2.52, 3.55, 0.36, 15.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimsonSoft,
  });
  txt(s, 'Course brief laptop baseline (p. 3)\nQualitative rejection · zero fake scores', 0.65, 2.98, 3.55, 0.70, 11.8, {
    color: C.silverDark, lineSpacingMultiple: 1.36,
  });

  const fails = [
    ['Tier 1 · Sets', 'Drops Lean proofRef IDs & breaks SVG layout', false],
    ['Tier 2 · IVT', 'Hallucinates [a, b] bisection instead of closed cover', true],
    ['Tier 3 · Tychonoff', 'Total JSON, scope & quantifier collapse', true],
  ];
  fails.forEach(([tier, msg, crit], i) => {
    const ry = 1.40 + i * 0.84;
    if (i > 0) ruleH(s, 4.46, ry - 0.14, 8.22, C.darkRule, 0.8);
    dot(s, 4.62, ry + 0.24, 0.11, crit ? C.crimsonBright : C.silverDark);
    txt(s, tier, 4.90, ry + 0.04, 2.38, 0.42, 15.0, {
      fontFace: 'Bahnschrift', bold: true, color: C.white, valign: 'mid',
    });
    txt(s, msg, 7.38, ry + 0.04, 5.30, 0.42, 14.0, {
      color: crit ? C.crimsonSoft : C.silverDark, valign: 'mid',
    });
  });

  // Bottom half: Clean Controlled Replacement Pair (huge 18pt typography!)
  ruleH(s, 0.65, 4.42, 12.03, C.darkRule, 1.0);
  txt(s, 'CONTROLLED REPLACEMENT · ISOLATING REASONING EFFORT', 0.65, 4.66, 10.0, 0.30, 11.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimsonSoft, charSpacing: 1.0,
  });

  box(s, 0.65, 5.14, 5.62, 1.34, { fill: C.darkSurface, border: C.silverDark, lineWidth: 0.9, chamfer: 'one' });
  txt(s, 'GPT-6.1 Terra  ·  medium', 0.92, 5.34, 5.10, 0.42, 18.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.white,
  });
  txt(s, 'Standard frontier reasoning baseline', 0.92, 5.84, 5.10, 0.34, 12.5, { color: C.silverDark });

  txt(s, 'vs.', 6.32, 5.56, 0.66, 0.48, 16.0, {
    fontFace: 'Bahnschrift', bold: true, color: C.silverDark, align: 'center', valign: 'mid',
  });

  box(s, 7.04, 5.14, 5.64, 1.34, { fill: C.crimsonDark, border: C.crimsonBright, lineWidth: 1.0, chamfer: 'one' });
  txt(s, 'GPT-6.2 Astra  ·  xhigh', 7.30, 5.34, 5.10, 0.42, 18.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.white,
  });
  txt(s, 'Extra-high reasoning & deep self-critique', 7.30, 5.84, 5.10, 0.34, 12.5, { color: C.crimsonPale });

  s.addNotes(
    'SLIDE 04 — WHY QWEN3.5-0.8B FAILS (0:55)\n' +
    '- The course brief suggested testing laptop-scale models like Qwen3.5-0.8B. On Tier 2 IVT, seeing "intermediate value" hijacked attention into memorized textbook bisection instead of Mathlib’s closed-cover proof, and Tier 3 collapsed structurally.\n' +
    '- We disqualify it qualitatively (zero fabricated numbers) and run a controlled reasoning-effort comparison: GPT-6.1 Terra (medium) vs. GPT-6.2 Astra (xhigh).'
  );
}

// =========================================================================
// SLIDE 05 — QUANTITATIVE BENCHMARK (Integrated dials + native PowerPoint charts!)
// =========================================================================
{
  const s = addCleanSlide({
    dark: false,
    num: 5,
    title: 'Reasoning effort unlocks ',
    accentTitle: 'LLM self-critique (v1 → v2)',
  });

  // Clean readable legend line (replaces tiny 7.6pt footer text!)
  txt(s, '6 isolated runs (runs/summary.json)   ·   Outer crimson ring: Astra (xhigh)   ·   Inner gray ring: Terra (med)', 0.65, 0.96, 12.03, 0.28, 11.2, {
    color: C.mutedLight,
  });

  const dials = [
    { y: 1.36, img: R('gauge-gate.png'), val: '3/3', lbl: 'Pass gate 1st try', sub: 'Terra: 2/3 (+1 repair)' },
    { y: 3.18, img: R('gauge-depth.png'), val: '+92%', lbl: 'Self-critique gain', sub: 'Terra stalls (+10%)' },
    { y: 5.00, img: R('gauge-coverage.png'), val: '100%', lbl: 'Lean IDs covered', sub: 'Terra: 87.5% Tier 3' },
  ];
  dials.forEach((d) => {
    box(s, 0.65, d.y, 3.38, 1.66, { fill: C.white, border: C.ruleLight, lineWidth: 0.85, chamfer: 'diag' });
    s.addImage({ path: d.img, x: 0.74, y: d.y + 0.11, w: 1.44, h: 1.44 });
    txt(s, d.val, 0.76, d.y + 0.56, 1.40, 0.52, 18.0, {
      fontFace: 'Bahnschrift', bold: true, color: C.obsidian, align: 'center', valign: 'mid',
    });
    txt(s, d.lbl, 2.24, d.y + 0.36, 1.68, 0.40, 12.8, { fontFace: 'Bahnschrift', bold: true, color: C.obsidian });
    txt(s, d.sub, 2.24, d.y + 0.82, 1.68, 0.44, 10.5, { color: C.mutedLight, lineSpacingMultiple: 1.2 });
  });

  // Integrated native PowerPoint charts (preserved & enlarged!)
  box(s, 4.18, 1.36, 4.34, 5.30, { fill: C.white, border: C.ruleLight, lineWidth: 0.85, chamfer: 'one' });
  s.addChart(
    pptx.ChartType.bar,
    [
      { name: 'Terra v1', labels: ['Tier 1', 'Tier 2', 'Tier 3'], values: [t1Terra.initialOperationCount, t2Terra.initialOperationCount, t3Terra.initialOperationCount] },
      { name: 'Terra v2', labels: ['Tier 1', 'Tier 2', 'Tier 3'], values: [t1Terra.revisedOperationCount, t2Terra.revisedOperationCount, t3Terra.revisedOperationCount] },
      { name: 'Astra v1', labels: ['Tier 1', 'Tier 2', 'Tier 3'], values: [t1Astra.initialOperationCount, t2Astra.initialOperationCount, t3Astra.initialOperationCount] },
      { name: 'Astra v2', labels: ['Tier 1', 'Tier 2', 'Tier 3'], values: [t1Astra.revisedOperationCount, t2Astra.revisedOperationCount, t3Astra.revisedOperationCount] },
    ],
    {
      x: 4.26, y: 1.44, w: 4.18, h: 5.14,
      barDir: 'col', barGrouping: 'clustered',
      showTitle: true, title: 'SVG Elements: 1st Draft (v1) → Critique (v2)',
      titleFontFace: 'Bahnschrift', titleFontSize: 11.2, titleColor: C.obsidian,
      chartColors: [C.barTerra1, C.barTerra2, C.barAstra1, C.barAstra2],
      showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0',
      dataLabelFontFace: 'Bahnschrift', dataLabelFontSize: 9.5, dataLabelColor: C.obsidian,
      showLegend: true, legendPos: 'b', legendFontFace: 'Segoe UI', legendFontSize: 9.5, legendColor: C.ink,
      catAxisLabelFontFace: 'Bahnschrift', catAxisLabelFontSize: 10.5, catAxisLabelColor: C.obsidian,
      valAxisLabelFontFace: 'Segoe UI', valAxisLabelFontSize: 9.2, valAxisLabelColor: C.mutedLight,
      valAxisMaxVal: 30,
      valGridLine: { color: 'E4E2DE', size: 0.5 }, catGridLine: { style: 'none' },
      catAxisLineShow: true, valAxisLineShow: false,
    }
  );

  box(s, 8.68, 1.36, 4.00, 5.30, { fill: C.white, border: C.ruleLight, lineWidth: 0.85, chamfer: 'one' });
  s.addChart(
    pptx.ChartType.bar,
    [
      { name: 'Terra (med)', labels: ['Lean Links', 'Claims', 'Steps', 'What-Ifs'], values: [aggTerra.avgCorrespondenceCount, aggTerra.avgClaimCount, aggTerra.avgStepCount, aggTerra.avgProbeCount] },
      { name: 'Astra (xhigh)', labels: ['Lean Links', 'Claims', 'Steps', 'What-Ifs'], values: [aggAstra.avgCorrespondenceCount, aggAstra.avgClaimCount, aggAstra.avgStepCount, aggAstra.avgProbeCount] },
    ],
    {
      x: 8.76, y: 1.44, w: 3.84, h: 5.14,
      barDir: 'col', barGrouping: 'clustered',
      showTitle: true, title: 'Mean Grounding Detail per Proof (v2)',
      titleFontFace: 'Bahnschrift', titleFontSize: 11.2, titleColor: C.obsidian,
      chartColors: [C.barTerra2, C.barAstra2],
      showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0.0',
      dataLabelFontFace: 'Bahnschrift', dataLabelFontSize: 9.5, dataLabelColor: C.obsidian,
      showLegend: true, legendPos: 'b', legendFontFace: 'Segoe UI', legendFontSize: 9.5, legendColor: C.ink,
      catAxisLabelFontFace: 'Bahnschrift', catAxisLabelFontSize: 10.0, catAxisLabelColor: C.obsidian,
      valAxisLabelFontFace: 'Segoe UI', valAxisLabelFontSize: 9.2, valAxisLabelColor: C.mutedLight,
      valAxisMaxVal: 10,
      valGridLine: { color: 'E4E2DE', size: 0.5 }, catGridLine: { style: 'none' },
      catAxisLineShow: true, valAxisLineShow: false,
    }
  );

  s.addNotes(
    'SLIDE 05 — QUANTITATIVE BENCHMARK RESULTS (1:15)\n' +
    '- Both models start around 11-16 SVG elements in Draft v1, but only extra-high reasoning genuinely uses the self-critique pass: Astra doubles diagram depth (+92%, 11->24, 12->25, 16->26) while Terra stalls (+10%).\n' +
    '- Right chart shows Astra also produces more explicit Lean-to-visual links (8.0 vs 6.0), mathematical claims (7.7 vs 5.7), walkthrough steps, and what-if probes.'
  );
}

// =========================================================================
// SLIDE 06 — TIER 3 OUTPUT DIFF (Vector-Sharp Giant Comparison — ZERO Blurry Screenshots!)
// Reconstructs the EXACT verbatim Tier-3 Terra vs Astra outputs at 13pt–17pt lecture-hall scale!
// =========================================================================
{
  const s = addCleanSlide({
    bgImage: R('three-llm_dark_grid.jpg'),
    dark: true,
    num: 6,
    title: 'Medium vs. xhigh reasoning: ',
    accentTitle: 'Tier 3 output diff',
  });

  const colW = 5.80;

  // ---------------- LEFT COLUMN: GPT-6.1 TERRA (MEDIUM) ----------------
  const lX = 0.65;
  ruleH(s, lX, 1.16, colW, C.silverDark, 2.2);
  txt(s, 'GPT-6.1 Terra (medium)', lX, 1.28, 3.60, 0.36, 15.0, {
    fontFace: 'Bahnschrift', bold: true, color: C.white,
  });
  txt(s, '17 ops  ·  87.5%', lX + 3.70, 1.32, 2.10, 0.28, 12.0, {
    fontFace: 'Consolas', bold: true, color: C.crimsonSoft, align: 'right',
  });

  // Native vector reconstruction of Terra's actual Tier-3 output (BIG 13pt–14pt font!)
  box(s, lX, 1.76, colW, 3.04, { fill: C.white, border: C.darkRule, lineWidth: 1.0 });

  // Top flow: Ultrafilter f -> At arbitrary index i (with highlighted corrupted glyph!)
  box(s, lX + 0.22, 1.98, 2.10, 1.38, { fill: C.alabaster, border: C.obsidian, lineWidth: 1.0 });
  txt(s, 'Ultrafilter f', lX + 0.34, 2.10, 1.86, 0.32, 13.5, { fontFace: 'Bahnschrift', bold: true, color: C.obsidian });
  txt(s, 'Product set\nbelongs to f', lX + 0.34, 2.50, 1.86, 0.68, 12.2, { color: C.ink, lineSpacingMultiple: 1.25 });

  arrowH(s, lX + 2.38, 2.67, lX + 2.74, C.crimson, 2.0);

  // Highlighted defect box with bright crimson frame & left stripe!
  box(s, lX + 2.80, 1.98, 2.78, 1.38, { fill: C.white, border: C.crimsonBright, lineWidth: 1.8 });
  box(s, lX + 2.80, 1.98, 0.08, 1.38, { fill: C.crimsonBright });
  txt(s, 'At arbitrary index i', lX + 2.98, 2.08, 2.50, 0.32, 13.5, { fontFace: 'Bahnschrift', bold: true, color: C.obsidian });
  txt(s, 'eval i maps f to X i', lX + 2.98, 2.46, 2.50, 0.30, 12.0, { color: C.ink });
  box(s, lX + 2.96, 2.84, 2.50, 0.38, { fill: C.crimsonPale, border: C.crimsonBright, lineWidth: 0.9 });
  txt(s, 'eval i??(s i)  ✗', lX + 3.04, 2.84, 2.34, 0.38, 12.5, {
    fontFace: 'Consolas', bold: true, color: C.crimson, valign: 'mid',
  });

  // Terra's prose-only bottom band
  box(s, lX + 0.22, 3.56, 5.36, 1.02, { fill: C.alabaster, border: C.ruleLight, lineWidth: 1.0 });
  txt(s, 'choose: select x i for every i  (prose summary)', lX + 0.38, 3.68, 5.04, 0.34, 13.0, {
    fontFace: 'Bahnschrift', bold: true, color: C.obsidian,
  });
  txt(s, 'All projections converge, hence f converges to x', lX + 0.38, 4.08, 5.04, 0.34, 12.0, {
    color: C.mutedLight,
  });

  // 2 punchy takeaways under Terra
  const terraPts = [
    'Corrupted math token: emits eval i??(s i)',
    'Dropped expr_product_set · skips inverse-image proof',
  ];
  terraPts.forEach((line, i) => {
    const fy = 5.02 + i * 0.44;
    dot(s, lX + 0.12, fy + 0.17, 0.10, C.crimsonBright);
    txt(s, line, lX + 0.34, fy, colW - 0.36, 0.36, 13.5, {
      fontFace: 'Bahnschrift', color: C.crimsonSoft, valign: 'mid',
    });
  });

  // ---------------- RIGHT COLUMN: GPT-6.2 ASTRA (XHIGH) ----------------
  const rX = 6.88;
  ruleH(s, rX, 1.16, colW, C.crimsonBright, 2.5);
  txt(s, 'GPT-6.2 Astra (xhigh)', rX, 1.28, 3.60, 0.36, 15.0, {
    fontFace: 'Bahnschrift', bold: true, color: C.white,
  });
  txt(s, '26 ops  ·  100%', rX + 3.70, 1.32, 2.10, 0.28, 12.0, {
    fontFace: 'Consolas', bold: true, color: C.white, align: 'right',
  });

  // Native vector reconstruction of Astra's actual Tier-3 coordinate ledger (BIG 13pt–15pt math!)
  box(s, rX, 1.76, colW, 3.04, { fill: C.white, border: C.crimsonBright, lineWidth: 1.2 });

  // Top row: Product space P ⊆ C_i  -->  Factor X_i (exact inverse-image pushforward!)
  box(s, rX + 0.22, 1.98, 2.30, 1.38, { fill: C.white, border: C.obsidian, lineWidth: 1.0 });
  txt(s, 'Product space · f', rX + 0.34, 2.08, 2.08, 0.32, 13.5, { fontFace: 'Bahnschrift', bold: true, color: C.obsidian });
  txt(s, 'P ⊆ Cᵢ = {u | u i ∈ s i}\n⇒ Cᵢ ∈ f (upward)', rX + 0.34, 2.48, 2.08, 0.74, 12.2, {
    color: C.ink, lineSpacingMultiple: 1.32,
  });

  arrowH(s, rX + 2.58, 2.67, rX + 2.90, C.crimson, 2.0);

  box(s, rX + 2.96, 1.98, 2.62, 1.38, { fill: C.alabaster, border: C.obsidian, lineWidth: 1.0 });
  txt(s, 'Factor Xᵢ · gᵢ = map f', rX + 3.08, 2.08, 2.40, 0.32, 13.5, { fontFace: 'Bahnschrift', bold: true, color: C.obsidian });
  txt(s, 'A ∈ gᵢ ⇔ evalᵢ⁻¹(A) ∈ f', rX + 3.08, 2.48, 2.40, 0.34, 12.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimson,
  });
  txt(s, 'Compact sᵢ ⇒ ∃ a, Q(i, a)', rX + 3.08, 2.88, 2.40, 0.34, 12.0, { color: C.ink });

  // Astra's signature crimson-framed Axiom of Choice jump band (GIANT 15pt math!)
  box(s, rX + 0.22, 3.56, 5.36, 1.02, { fill: C.white, border: C.crimson, lineWidth: 1.8 });
  box(s, rX + 0.22, 3.56, 0.09, 1.02, { fill: C.crimson });
  txt(s, '∀ i, ∃ a, Q(i, a)', rX + 0.44, 3.78, 1.96, 0.56, 15.0, {
    fontFace: 'Bahnschrift', bold: true, color: C.obsidian, valign: 'mid',
  });
  txt(s, 'choose', rX + 2.38, 3.64, 0.94, 0.30, 12.0, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimson, align: 'center',
  });
  arrowH(s, 9.30, 4.10, 10.18, C.crimson, 2.0);
  txt(s, 'hx : ∀ i, Q(i, x i)', rX + 3.44, 3.78, 2.04, 0.56, 15.0, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimson, align: 'right', valign: 'mid',
  });

  // 2 punchy takeaways under Astra
  const astraPts = [
    'Exact pushforward law: A ∈ gᵢ ⇔ evalᵢ⁻¹(A) ∈ f',
    'Explicit ∀i, ∃a → choose → hx jump (100% Lean cov.)',
  ];
  astraPts.forEach((line, i) => {
    const fy = 5.02 + i * 0.44;
    dot(s, rX + 0.12, fy + 0.17, 0.10, C.white);
    txt(s, line, rX + 0.34, fy, colW - 0.36, 0.36, 13.5, {
      fontFace: 'Bahnschrift', color: C.white, valign: 'mid',
    });
  });

  ruleV(s, 6.66, 1.20, 4.70, C.darkRule, 0.85);
  ruleH(s, 0.65, 6.04, 12.03, C.darkRule, 0.85);
  txt(s, 'Verbatim content from Tier 3 SVG runs  ·  All 6 runs invented 6 distinct visual metaphors (0 templates).', 0.65, 6.20, 12.03, 0.34, 12.0, {
    fontFace: 'Bahnschrift', color: C.silverDark, align: 'center', valign: 'mid',
  });

  s.addNotes(
    'SLIDE 06 — TIER 3 OUTPUT DIFF (1:15)\n' +
    '- Reconstructed verbatim from both models’ actual Tier 3 Tychonoff SVG outputs so every symbol is readable from the back row.\n' +
    '- Left (Terra medium): stays at prose summaries, corrupts the preimage symbol into eval i??(s i), and omits expr_product_set (87.5% coverage).\n' +
    '- Right (Astra xhigh): proves the inverse-image pushforward identity A ∈ gᵢ ⇔ evalᵢ⁻¹(A) ∈ f and cleanly isolates the Axiom of Choice jump from ∀i, ∃a to one chosen function hx : ∀i.'
  );
}

// =========================================================================
// SLIDE 07 — 2-PAGE MONOCHROME LATEX PDFs (Readable Page Highlights + Authentic Spread!)
// =========================================================================
{
  const s = addCleanSlide({
    dark: false,
    num: 7,
    title: 'Same LLM grounding → ',
    accentTitle: '2-page monochrome LaTeX PDF',
  });

  // Left top crimson summary slab (compact & crisp)
  box(s, 0.65, 1.16, 3.64, 2.38, { fill: C.crimsonDark, chamfer: 'one' });
  box(s, 0.65, 1.16, 0.09, 2.38, { fill: C.crimsonBright });

  txt(s, '9 lines → 2 pp', 0.92, 1.40, 3.20, 0.64, 32, { fontFace: 'Bahnschrift', bold: true, color: C.white });
  txt(s, '6 / 6 monochrome A4 PDFs verified', 0.92, 2.12, 3.20, 0.34, 13.0, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimsonSoft,
  });
  txt(s, 'Compiled offline via KaTeX Computer Modern', 0.92, 2.64, 3.20, 0.64, 12.0, {
    color: C.white, lineSpacingMultiple: 1.32,
  });

  // Left bottom: 2 BIG readable callout cards explaining what's inside the two real pages!
  const pdfNotes = [
    ['Page 1 · Derived Proof', 'States Theorem 1, proves projection Lemma 1, and closes Tychonoff with □.'],
    ['Page 2 · Rigor & Source', 'Adds box-topology counterexample Remark + verbatim Lean line table (L1165–1171).'],
  ];
  pdfNotes.forEach(([head, body], i) => {
    const ny = 3.78 + i * 1.54;
    box(s, 0.65, ny, 3.64, 1.36, { fill: C.white, border: C.ruleLight, lineWidth: 0.85, chamfer: 'one' });
    box(s, 0.65, ny, 0.08, 1.36, { fill: i === 0 ? C.obsidian : C.crimson });
    txt(s, head, 0.90, ny + 0.16, 3.24, 0.32, 13.5, { fontFace: 'Bahnschrift', bold: true, color: i === 0 ? C.obsidian : C.crimson });
    txt(s, body, 0.90, ny + 0.54, 3.24, 0.72, 11.8, { color: C.ink, lineSpacingMultiple: 1.30 });
  });

  // Right: Authentic monochrome A4 Tychonoff spread (1407x1953 ratio 0.72043 -> 3.92" x 5.44")
  const cardH = 5.44, cardW = 3.919;
  s.addImage({ path: R('paper-gallery-p1.png'), x: 4.60, y: 1.14, w: cardW, h: cardH });
  s.addImage({ path: R('paper-gallery-p2.png'), x: 8.76, y: 1.14, w: cardW, h: cardH });

  s.addNotes(
    'SLIDE 07 — 2-PAGE MONOCHROME LATEX PDFs (1:00)\n' +
    '- Both Terra and Astra also author formal manuscripts compiled offline via KaTeX Computer Modern into pure monochrome A4 PDFs strictly <= 2 pages (6/6 verified via PyMuPDF).\n' +
    '- The left callouts highlight the key parts of the real Tychonoff pages on the right: derived Lemma 1 and continuous proof on Page 1, plus the box-topology counterexample and Lean line-alignment table on Page 2.'
  );
}

// =========================================================================
// SLIDE 08 — SAFETY GATE & BOUNDARIES (Big readable JSON diff + 3 crisp boundaries!)
// =========================================================================
{
  const s = addCleanSlide({
    bgImage: R('three-llm_dark_grid.jpg'),
    dark: true,
    num: 8,
    title: 'Deterministic guardrails: ',
    accentTitle: 'real catch & boundaries',
  });

  // Enlarged verbatim JSON diff (11.2pt Consolas — effortless to read from back row!)
  box(s, 0.65, 1.24, 5.26, 2.66, { fill: C.darkCode, border: C.crimsonBright, lineWidth: 1.0 });
  box(s, 0.65, 1.24, 0.09, 2.66, { fill: C.crimsonBright });
  txt(s, 'RAW TERRA v2  ·  BLOCKED (6 ERRORS)', 0.90, 1.38, 4.86, 0.30, 11.2, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimsonSoft, charSpacing: 0.6,
  });
  txt(s, '"options": [{\n  "id": "option0",\n  "proofRefs": ["hyp_x", "expr_lhs"]\n  // ✗ missing singular proofRef\n}]', 0.90, 1.80, 4.86, 1.56, 11.0, {
    fontFace: 'Consolas', color: C.white, lineSpacingMultiple: 1.34,
  });
  txt(s, 'Raw errors preserved in JSON', 0.90, 3.48, 4.86, 0.28, 10.8, { color: C.crimsonSoft });

  // Center arrow
  txt(s, '1-step\nrepair', 5.96, 1.86, 1.16, 0.62, 11.8, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, align: 'center', lineSpacingMultiple: 1.14,
  });
  arrowH(s, 6.04, 2.62, 7.04, C.white, 2.0);

  // Right repaired JSON block
  box(s, 7.14, 1.24, 5.54, 2.66, { fill: C.darkCode, border: C.silverDark, lineWidth: 0.95 });
  box(s, 7.14, 1.24, 0.09, 2.66, { fill: C.white });
  txt(s, 'REPAIRED DRAFT  ·  0 ERRORS · 100% COV.', 7.38, 1.38, 5.14, 0.30, 11.2, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, charSpacing: 0.6,
  });
  txt(s, '"options": [{\n  "id": "option0",\n  "proofRef": "hyp_x",   // ✓ bound\n  "explanation": "Outside both..."\n}]', 7.38, 1.80, 5.14, 1.56, 11.0, {
    fontFace: 'Consolas', color: C.white, lineSpacingMultiple: 1.34,
  });
  txt(s, 'Plus 4 honest LLM ToolRequests logged outside v1 SVG tools', 7.38, 3.48, 5.14, 0.28, 10.8, {
    color: C.silverDark,
  });

  // Bottom 3 clean, big-font boundaries (zero paragraphs!)
  ruleH(s, 0.65, 4.34, 12.03, C.darkRule, 0.9);
  const lims = [
    ['01 · Pinned Corpus', 'Verbatim Mathlib4 today;\nlive Lean InfoTree is next.'],
    ['02 · Gate ≠ Proof Check', 'Checks IDs, scopes & bounds;\nexperts still verify prose.'],
    ['03 · Reasoning Floor', '0.8B fails Tier 2–3;\nhuman study ready for Dec 23.'],
  ];
  lims.forEach(([head, body], i) => {
    const lx = 0.65 + i * 4.14;
    const lw = 3.74;
    ruleH(s, lx, 4.74, 0.96, C.crimsonBright, 2.4);
    txt(s, head, lx, 4.92, lw, 0.38, 15.5, { fontFace: 'Bahnschrift', bold: true, color: C.white });
    txt(s, body, lx, 5.42, lw, 0.94, 13.0, { color: C.silverDark, lineSpacingMultiple: 1.40 });
  });

  s.addNotes(
    'SLIDE 08 — DETERMINISTIC GUARDRAILS & BOUNDARIES (1:00)\n' +
    '- Top: verbatim JSON defect caught on Tier 1 Terra (plural proofRefs omitted singular proofRef on 6 probe options). Our gate blocked rendering, preserved all 6 raw errors, and fixed it via 1 bounded repair step.\n' +
    '- Across all 6 runs we also captured 4 ToolRequests where LLMs asked for tools beyond our 8 v1 SVG primitives.\n' +
    '- Bottom: three honest boundaries — static pinned corpus vs live Lean, structural validation vs mathematical proof checking, and the sub-1B reasoning floor.'
  );
}

// =========================================================================
// SLIDE 09 — NEW: FIRST PILOT (n = 5) — WHY SEQUENTIAL 6-PDF READING FAILED
// Light Alabaster visual breakdown directly motivating the Slide 10 methodology pivot!
// (Zero fabricated numeric scores — purely honest pilot feasibility findings.)
// =========================================================================
{
  const s = addCleanSlide({
    dark: false,
    num: 9,
    title: 'First pilot (n = 5): ',
    accentTitle: 'reading all 6 PDFs in a row failed',
  });

  // Top visual strip: n = 5 anchor + 6 sequential PDF chain visibly escalating into overload
  box(s, 0.65, 1.18, 12.03, 1.56, { fill: C.white, border: C.ruleLight, lineWidth: 0.9 });
  box(s, 0.65, 1.18, 0.10, 1.56, { fill: C.crimson });

  txt(s, 'n = 5', 0.94, 1.32, 2.00, 0.80, 44, { fontFace: 'Bahnschrift', bold: true, color: C.crimson });
  txt(s, 'Initial pilot setup', 0.94, 2.18, 2.20, 0.34, 12.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.obsidian,
  });

  txt(s, 'Every reader got all 6 two-page PDFs sequentially (12 dense pages straight):', 3.10, 1.34, 9.30, 0.34, 13.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.obsidian,
  });

  const seq = [
    ['1', 'T1 · PDF A', C.alabaster, C.obsidian, C.ruleLight],
    ['2', 'T1 · PDF B', C.alabaster, C.obsidian, C.ruleLight],
    ['3', 'T2 · PDF A', C.stone, C.obsidian, C.obsidian],
    ['4', 'T2 · PDF B', C.stone, C.obsidian, C.obsidian],
    ['5', 'T3 · PDF A', C.crimsonDark, C.white, C.crimsonDark],
    ['6', 'T3 · PDF B', C.crimson, C.white, C.crimson],
  ];
  seq.forEach(([idx, lbl, fill, fg, bdr], i) => {
    const sx = 3.10 + i * 1.58;
    box(s, sx, 1.84, 1.36, 0.68, { fill, border: bdr, lineWidth: 0.9 });
    txt(s, lbl, sx, 1.84, 1.36, 0.68, 11.2, {
      fontFace: 'Consolas', bold: true, color: fg, align: 'center', valign: 'mid',
    });
    if (i < 5) arrowH(s, sx + 1.38, 2.18, sx + 1.56, i >= 3 ? C.crimson : C.mutedLight, 1.3);
  });

  // Middle: 3 crystal-clear reasons why sequential all-6 reading proved unfeasible
  const problems = [
    ['01 · Severe Reading Fatigue', '12 pages of formal proofs in one sitting exhausted readers long before Tier 3 Tychonoff.', C.obsidian],
    ['02 · Carry-Over Learning', 'Seeing both PDFs for the same theorem leaked the core proof trick from Paper 1 into Paper 2.', C.crimson],
    ['03 · Order & Anchoring Bias', 'Fixed sequential reading anchored judgments on whichever model appeared first per theorem.', C.obsidian],
  ];
  problems.forEach(([head, body, barCol], i) => {
    const px = 0.65 + i * 4.10;
    const pw = 3.83;
    box(s, px, 3.04, pw, 2.26, { fill: C.white, border: C.ruleLight, lineWidth: 0.85 });
    box(s, px, 3.04, pw, 0.07, { fill: barCol });
    txt(s, head, px + 0.22, 3.28, pw - 0.44, 0.38, 15.0, {
      fontFace: 'Bahnschrift', bold: true, color: barCol === C.crimson ? C.crimson : C.obsidian,
    });
    txt(s, body, px + 0.22, 3.80, pw - 0.44, 1.28, 12.8, {
      color: C.ink, lineSpacingMultiple: 1.38,
    });
  });

  // Bottom pivot callout bridging directly into Slide 10's redesigned methodology
  box(s, 0.65, 5.62, 12.03, 0.94, { fill: C.obsidian, chamfer: 'one' });
  box(s, 0.65, 5.62, 0.11, 0.94, { fill: C.crimsonBright });
  s.addText(
    [
      { text: 'Protocol pivot  →  ', options: { fontFace: 'Bahnschrift', fontSize: 15.5, bold: true, color: C.crimsonSoft } },
      { text: 'Split Students (3 of 6 PDFs, cross-over) & Teachers (3 flipped AB / BA pairs)', options: { fontFace: 'Bahnschrift', fontSize: 15.5, bold: true, color: C.white } },
    ],
    { x: 0.98, y: 5.78, w: 11.46, h: 0.62, margin: 0, valign: 'mid' }
  );

  s.addNotes(
    'SLIDE 09 — FIRST PILOT (n = 5): WHY SEQUENTIAL 6-PDF READING FAILED (0:55)\n' +
    '- Before locking our evaluation design, we ran an initial pilot with 5 participants where everyone read all 6 PDFs sequentially (1 of each in a row = 12 pages of dense formal proofs).\n' +
    '- In practice this was not feasible: reading fatigue hit hard before Tier 3, reading two explanations of the same theorem caused carry-over learning from Paper 1 into Paper 2, and sequential ordering anchored judgments.\n' +
    '- That pilot failure directly led us to redesign our methodology on the next slide.'
  );
}

// =========================================================================
// SLIDE 10 — REDESIGNED HUMAN EVALUATION PLAN (Dark Obsidian — clean L/D alternation!)
// =========================================================================
{
  const s = addCleanSlide({
    bgImage: R('three-llm_dark_grid.jpg'),
    dark: true,
    num: 10,
    title: 'Redesigned evaluation: ',
    accentTitle: 'testing the 6 PDFs at small N',
  });

  // Clean top blinding banner
  box(s, 0.65, 1.16, 12.03, 0.68, { fill: C.darkSurface, border: C.crimsonBright, lineWidth: 0.95, chamfer: 'one' });
  box(s, 0.65, 1.16, 0.09, 0.68, { fill: C.crimsonBright });
  s.addText(
    [
      { text: 'All 6 monochrome PDFs blinded as Paper A / Paper B  ', options: { fontFace: 'Bahnschrift', fontSize: 14.5, bold: true, color: C.white } },
      { text: '— model & effort headers stripped', options: { fontFace: 'Segoe UI', fontSize: 13.0, color: C.crimsonSoft } },
    ],
    { x: 0.92, y: 1.24, w: 11.50, h: 0.52, margin: 0, valign: 'mid' }
  );

  // Middle two clean track cards
  const pY = 2.04, pH = 2.92, pW = 5.84;

  // Track A — Students
  box(s, 0.65, pY, pW, pH, { fill: C.darkSurface, border: C.darkRule, lineWidth: 0.9 });
  box(s, 0.65, pY, pW, 0.07, { fill: C.white });

  txt(s, 'Students', 0.88, pY + 0.18, 2.20, 0.36, 16.5, { fontFace: 'Bahnschrift', bold: true, color: C.white });
  txt(s, '3 of 6 PDFs  ·  ~20 min', 3.24, pY + 0.24, 3.04, 0.28, 11.5, {
    fontFace: 'Consolas', color: C.silverDark, align: 'right',
  });

  const stuRows = [
    ['Grp 1', ['T1: Terra', 'T2: Astra', 'T3: Terra']],
    ['Grp 2', ['T1: Astra', 'T2: Terra', 'T3: Astra']],
  ];
  stuRows.forEach(([grp, seq], r) => {
    const ry = pY + 0.74 + r * 0.52;
    txt(s, grp, 0.88, ry, 0.78, 0.38, 11.5, { fontFace: 'Bahnschrift', bold: true, color: C.silverDark, valign: 'mid' });
    seq.forEach((cell, c) => {
      const isA = cell.includes('Astra');
      const cx = 1.72 + c * 1.56;
      box(s, cx, ry, 1.38, 0.38, { fill: isA ? C.crimson : C.obsidian, border: isA ? C.crimsonBright : C.silverDark, lineWidth: 0.85 });
      txt(s, cell, cx, ry, 1.38, 0.38, 10.5, {
        fontFace: 'Consolas', bold: true, color: C.white, align: 'center', valign: 'mid',
      });
      if (c < 2) arrowH(s, cx + 1.40, ry + 0.19, cx + 1.54, C.silverDark, 1.1);
    });
  });

  ruleH(s, 0.88, pY + 1.88, 5.38, C.darkRule, 0.75);
  txt(s, '1 PDF per theorem (labels hidden) prevents carry-over.\nBlind 0–6 rubric kept separate from Confidence (1–5).', 0.88, pY + 2.02, 5.38, 0.72, 12.0, {
    color: C.silverDark, lineSpacingMultiple: 1.34,
  });

  // Track B — Teachers / Faculty
  const rX = 6.84;
  box(s, rX, pY, pW, pH, { fill: C.darkSurface, border: C.crimsonBright, lineWidth: 0.95 });
  box(s, rX, pY, pW, 0.07, { fill: C.crimsonBright });

  txt(s, 'Teachers / Faculty', rX + 0.23, pY + 0.18, 2.80, 0.36, 16.5, { fontFace: 'Bahnschrift', bold: true, color: C.crimsonSoft });
  txt(s, 'All 6 PDFs  ·  3 pairs', rX + 3.16, pY + 0.24, 2.46, 0.28, 11.5, {
    fontFace: 'Consolas', color: C.silverDark, align: 'right',
  });

  const tchRows = [
    ['Odd',  ['T1: T→A', 'T2: A→T', 'T3: T→A']],
    ['Even', ['T1: A→T', 'T2: T→A', 'T3: A→T']],
  ];
  tchRows.forEach(([grp, seq], r) => {
    const ry = pY + 0.74 + r * 0.52;
    txt(s, grp, rX + 0.23, ry, 0.74, 0.38, 11.5, { fontFace: 'Bahnschrift', bold: true, color: C.silverDark, valign: 'mid' });
    seq.forEach((cell, c) => {
      const aFirst = cell.includes('A→T');
      const cx = rX + 1.06 + c * 1.56;
      box(s, cx, ry, 1.42, 0.38, { fill: aFirst ? C.crimson : C.obsidian, border: aFirst ? C.crimsonBright : C.silverDark, lineWidth: 0.85, chamfer: 'one' });
      txt(s, cell, cx, ry, 1.42, 0.38, 10.5, {
        fontFace: 'Consolas', bold: true, color: C.white, align: 'center', valign: 'mid',
      });
    });
  });

  ruleH(s, rX + 0.23, pY + 1.88, 5.38, C.darkRule, 0.75);
  txt(s, 'Flip AB / BA order per pair to cancel anchoring.\nAudit error count vs. Lean 4 + blinded preference.', rX + 0.23, pY + 2.02, 5.38, 0.72, 12.0, {
    color: C.silverDark, lineSpacingMultiple: 1.34,
  });

  // Bottom 3 clean, readable small-N controls
  const controls = [
    ['01 · Counterbalanced Order', 'Rotate tier order & AB / BA pairs so fatigue never hits one model.'],
    ['02 · Within-Subject Pairing', 'Astra − Terra deltas per reader cancel skill variance at small N.'],
    ['03 · Honest Small-N Stats', 'Report exact n, win/tie/loss & margin notes — no fake p-values.'],
  ];
  controls.forEach(([head, body], i) => {
    const cx = 0.65 + i * 4.14;
    const cw = 3.74;
    ruleH(s, cx, 5.26, 0.90, i === 1 ? C.crimsonBright : C.white, 2.2);
    txt(s, head, cx, 5.42, cw, 0.32, 13.2, { fontFace: 'Bahnschrift', bold: true, color: C.white });
    txt(s, body, cx, 5.80, cw, 0.80, 11.6, { color: C.silverDark, lineSpacingMultiple: 1.34 });
  });

  s.addNotes(
    'SLIDE 10 — REDESIGNED HUMAN EVALUATION PLAN FOR THE 6 PDFs (1:15)\n' +
    '- Directly fixes every issue observed in our n = 5 sequential pilot.\n' +
    '- First, blind all 6 monochrome PDFs by stripping model and effort headers into Paper A / Paper B.\n' +
    '- Students now read only 3 of the 6 PDFs (one per proof, cross-over T-A-T vs A-T-A) so session time stays ~20 minutes and reading one version never leaks the trick into the other, scored blindly on a 0-6 rubric separate from confidence.\n' +
    '- Teachers already know these proofs, so they read all 6 PDFs in 3 blinded pairs with AB/BA order flipping to cancel anchoring, auditing directly against verbatim Lean 4.\n' +
    '- We report within-subject paired deltas, exact n, win/tie/loss counts, and qualitative margin notes — zero fabricated scores.'
  );
}

// =========================================================================
// SLIDE 11 — CLEAN ALABASTER SOURCES & AI DISCLOSURE (Perfect L/D Alternation!)
// =========================================================================
{
  const s = addCleanSlide({
    dark: false,
    num: 11,
    title: 'Sources & ',
    accentTitle: 'Generative AI disclosure',
  });

  // Left: Large readable clickable sources
  ruleH(s, 0.65, 1.24, 1.10, C.obsidian, 2.2);
  txt(s, 'SOURCES', 0.65, 1.40, 4.00, 0.30, 11.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.crimson, charSpacing: 1.1,
  });

  const refs = [
    ['[01] Mathlib4 c2eaf80 — Lean 4 theorems', REFS.mathlib],
    ['[02] Paperproof — proof tree baseline', REFS.paperproof],
    ['[03] ProofWidgets4 — Lean UI target', REFS.proofwidgets],
    ['[04] LeanTutor (2025) — proof tutoring', REFS.leantutor],
    ['[05] KaTeX Computer Modern — ≤ 2 pp PDF', REFS.katex],
    ['[06] Three.js WebGL — 3D LLM diagrams', REFS.threejs],
  ];
  refs.forEach(([label, url], i) => {
    txt(s, label, 0.65, 1.88 + i * 0.48, 5.56, 0.36, 12.8, {
      color: C.obsidian, bold: i === 0, hyperlink: { url },
    });
  });

  txt(s, 'CST & pedagogy literature cited in our Oct 26 proposal.', 0.65, 4.94, 5.50, 0.34, 11.0, {
    italic: true, color: C.mutedLight,
  });

  ruleV(s, 6.48, 1.24, 4.10, C.ruleLight, 0.9);

  // Right: Large, crystal-clear AI role matrix
  ruleH(s, 6.84, 1.24, 1.10, C.crimson, 2.2);
  txt(s, 'GENERATIVE AI ROLES', 6.84, 1.40, 4.50, 0.30, 11.5, {
    fontFace: 'Bahnschrift', bold: true, color: C.obsidian, charSpacing: 1.1,
  });

  const roles = [
    ['Subject Models', 'GPT-6.2 Astra (xhigh) & GPT-6.1 Terra (med)\n6 visual runs + 6 formal manuscripts'],
    ['Failed Baseline', 'Qwen3.5-0.8B (course brief p. 3)\nDisqualified qualitatively · zero fake scores'],
    ['Build & Slides', 'Gemini 4 Neon & Codex (Oct proposal)\nStudio, PDF compiler, 3D visuals & slides'],
  ];
  roles.forEach(([role, detail], i) => {
    const y = 1.92 + i * 1.16;
    if (i > 0) ruleH(s, 6.84, y - 0.16, 5.84, C.ruleLight, 0.8);
    txt(s, role, 6.84, y, 1.90, 0.36, 13.0, { fontFace: 'Bahnschrift', bold: true, color: C.crimson });
    txt(s, detail, 8.80, y - 0.02, 3.88, 0.86, 11.8, { color: C.ink, lineSpacingMultiple: 1.30 });
  });

  // Clean integrity closing strip
  box(s, 0.65, 5.76, 12.03, 0.68, { fill: C.crimsonDark, chamfer: 'one' });
  box(s, 0.65, 5.76, 0.09, 0.68, { fill: C.crimsonBright });
  txt(s, 'Verbatim Mathlib4 c2eaf80   ·   Measured summary.json   ·   6 verified PDFs   ·   7/7 tests passing', 0.96, 5.88, 11.44, 0.44, 12.2, {
    fontFace: 'Bahnschrift', bold: true, color: C.white, valign: 'mid', charSpacing: 0.3,
  });

  s.addNotes(
    'SLIDE 11 — SOURCES & GENERATIVE AI DISCLOSURE\n' +
    '- Left: implementation and verification sources new since October (with foundational CST/pedagogy citations in our Oct 26 proposal).\n' +
    '- Right: explicit Generative AI role declaration separating experimental subject models, the disqualified 0.8B baseline, and engineering/slide assistance.'
  );
}

const outPath = path.join(__dirname, 'proof-explanation-studio-demo-results-clean.pptx');
pptx.writeFile({ fileName: outPath }).then(() => {
  console.log('Wrote 11-slide CLEAN presenter-aid deck:', outPath);
});
