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

const pptx = new pptxgen();
pptx.layout = 'LAYOUT_WIDE'; // 13.333" x 7.5"
pptx.title = 'Proof Explanation Studio — Demo & Results';
pptx.author = '4036GENAIY Research Project Team';
pptx.subject = 'Visual Aid Deck · Clean Swiss Monochrome & Muted Slate';
pptx.lang = 'en-GB';
pptx.theme = { headFontFace: 'Arial', bodyFontFace: 'Arial', lang: 'en-GB' };

const S = pptx.ShapeType;

// Ultra-clean Monochrome + Single Restrained Muted Slate Accent (zero loud/bright fills)
const C = {
  bg: 'FAFAF8',         // crisp alabaster paper
  white: 'FFFFFF',      // pure surface
  surface: 'F1F2F4',    // soft neutral code/box wash
  accentBg: 'ECEFF3',   // whisper cool-slate wash (replaces solid blue blocks)
  rule: 'D8DCE1',       // subtle hairline rule
  ruleDark: '24292F',   // crisp dark graphite rule
  black: '181C20',      // deep architectural charcoal
  ink: '2E343B',        // readable body charcoal
  muted: '68707A',      // cool neutral slate-gray
  slate: '8C95A1',      // mid neutral slate
  slateMid: '5E6B78',   // deeper cool slate
  slateLt: 'C9CFD6',    // light neutral slate
  accent: '344E68',     // single restrained desaturated Nordic slate-blue
  accentLt: '99AAB9',   // muted cool blue-gray
  alert: '7D3F3D',      // whisper muted oxblood (text & thin hairlines only)
  alertBg: 'F5EFEF',    // subtle warm tint for error markers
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

function txt(slide, value, x, y, w, h, size = 14, opts = {}) {
  slide.addText(value, {
    x, y, w, h,
    fontFace: opts.fontFace || 'Arial',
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

function ruleH(slide, x, y, w, color = C.ruleDark, width = 1.0) {
  slide.addShape(S.line, { x, y, w, h: 0, line: { color, width } });
}

function ruleV(slide, x, y, h, color = C.ruleDark, width = 1.0) {
  slide.addShape(S.line, { x, y, w: 0, h, line: { color, width } });
}

function arrowH(slide, x1, y, x2, color = C.ruleDark, width = 1.6) {
  slide.addShape(S.line, {
    x: x1, y, w: Math.max(0.05, x2 - x1), h: 0,
    line: { color, width, endArrowType: 'triangle' },
  });
}

function arrowV(slide, x, y1, y2, color = C.ruleDark, width = 1.6) {
  slide.addShape(S.line, {
    x, y: y1, w: 0, h: Math.max(0.05, y2 - y1),
    line: { color, width, endArrowType: 'triangle' },
  });
}

function flatRect(slide, x, y, w, h, fill = C.surface, border = null, lineWidth = 0.75) {
  slide.addShape(S.rect, {
    x, y, w, h,
    fill: { color: fill },
    line: border ? { color: border, width: lineWidth } : { color: fill, width: 0 },
  });
}

function dot(slide, cx, cy, d, fill = C.accent, border = null, lw = 1.0) {
  slide.addShape(S.ellipse, {
    x: cx - d / 2, y: cy - d / 2, w: d, h: d,
    fill: { color: fill },
    line: border ? { color: border, width: lw } : { color: fill, width: 0 },
  });
}

function addSwissSlide(sectionTag, title, num) {
  const slide = pptx.addSlide();
  slide.background = { color: C.bg };
  txt(slide, `${String(num).padStart(2, '0')}  ·  ${sectionTag.toUpperCase()}`, 0.65, 0.44, 6.5, 0.28, 10, {
    bold: true, color: C.accent, charSpacing: 1.2,
  });
  txt(slide, 'PROOF EXPLANATION STUDIO', 8.5, 0.44, 4.18, 0.28, 9.5, {
    color: C.muted, align: 'right', charSpacing: 0.8,
  });
  txt(slide, title, 0.65, 0.80, 12.03, 0.58, 30, { bold: true, color: C.black });
  ruleH(slide, 0.65, 6.96, 12.03, C.rule, 0.6);
  txt(slide, '4036GENAIY · Leiden University', 0.65, 7.04, 5.0, 0.26, 9.5, { color: C.muted });
  txt(slide, `${String(num).padStart(2, '0')} / 11`, 11.4, 7.04, 1.28, 0.26, 9.5, { bold: true, color: C.ink, align: 'right' });
  return slide;
}

// =========================================================================
// SLIDE 01 — COVER POSTER (Minimal, high-impact visual aid)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.bg };
  ruleV(s, 5.15, 0.58, 6.35, C.ruleDark, 1.1);

  txt(s, '4036GENAIY  ·  DEMO & RESULTS', 0.65, 0.62, 4.2, 0.30, 10.5, {
    bold: true, color: C.accent, charSpacing: 1.2,
  });

  txt(s, 'Proof\nExplanation\nStudio', 0.62, 1.95, 4.25, 2.95, 48, {
    bold: true, color: C.black, lineSpacingMultiple: 0.96,
  });

  txt(s, 'Leiden University · Dec 2026', 0.65, 6.50, 4.1, 0.32, 11.5, { color: C.muted });

  // Right: Bold typographic thesis + quiet geometric equation flow + 3 crisp numbers
  txt(s, 'Lean 4 code →\nFormal papers &\nvisual proofs', 5.65, 1.05, 6.95, 2.20, 34, {
    bold: true, color: C.black, lineSpacingMultiple: 1.06,
  });

  // Clean monochrome + whisper-slate pipeline bar
  flatRect(s, 5.65, 3.62, 2.00, 0.64, C.surface, C.rule, 0.9);
  txt(s, 'Lean 4', 5.65, 3.64, 2.00, 0.60, 14, { fontFace: 'Consolas', bold: true, color: C.black, align: 'center', valign: 'mid' });
  arrowH(s, 7.76, 3.94, 8.28, C.slate, 1.6);
  flatRect(s, 8.38, 3.62, 1.72, 0.64, C.accentBg, C.accent, 1.0);
  txt(s, 'LLM', 8.38, 3.64, 1.72, 0.60, 14, { bold: true, color: C.accent, align: 'center', valign: 'mid' });
  arrowH(s, 10.22, 3.94, 10.74, C.slate, 1.6);
  flatRect(s, 10.84, 3.62, 1.84, 0.64, C.white, C.ruleDark, 1.0);
  txt(s, '2-Page PDF', 10.84, 3.64, 1.84, 0.60, 13.5, { bold: true, color: C.black, align: 'center', valign: 'mid' });

  ruleH(s, 5.65, 4.92, 7.03, C.rule, 1.0);

  const stats = [
    ['3', 'Compact proofs\n(≤ 9 Lean lines)', C.black],
    ['2', 'Reasoning tiers\nTerra vs. Astra', C.black],
    ['≤ 2 pp', 'Formal LaTeX\nA4 papers', C.accent],
  ];
  stats.forEach(([n, l, col], i) => {
    const x = 5.65 + i * 2.40;
    txt(s, n, x, 5.14, 2.20, 0.72, 38, { bold: true, color: col });
    txt(s, l, x, 5.96, 2.20, 0.66, 12, { color: C.muted, lineSpacingMultiple: 1.2 });
  });

  s.addNotes(
    'SLIDE 01 — OPENING (0:45)\n' +
    '- Introduce Proof Explanation Studio: our research project asks whether an LLM can turn existing, verified Lean 4 proofs into optimal, mathematically faithful explanations for a specific reader.\n' +
    '- Today we share our working prototype, a 3-tier compact proof benchmark (all <= 9 lines so readers never get tired), our Qwen3.5-0.8B failed baseline case, real benchmark runs comparing GPT-6.1 Terra (medium) vs GPT-6.2 Astra (xhigh), 6 compiled monochrome <= 2-page formal academic PDFs, and our blinded human study.'
  );
}

// =========================================================================
// SLIDE 02 — THE GAP & ARCHITECTURE (PURE VISUAL STRATA DIAGRAM)
// =========================================================================
{
  const s = addSwissSlide('Core Idea', 'Formal validity ≠ human understanding', 2);

  // Left: Compressed Lean black-box visual
  txt(s, 'INPUT · OPAQUE TACTIC', 0.65, 1.72, 3.90, 0.28, 10, { bold: true, color: C.muted, charSpacing: 1.0 });
  flatRect(s, 0.65, 2.12, 3.95, 2.75, C.surface, C.rule, 0.9);
  txt(s, 'theorem isCompact_pi_infinite … := by\n  simp only [\n    isCompact_iff_ultrafilter_le_nhds,\n    nhds_pi, le_pi, le_principal_iff]\n  intro h f hfs\n  …\n  choose x hx using this\n  exact ⟨x, fun i => (hx i).left, …⟩', 0.85, 2.24, 3.55, 2.52, 10.5, {
    fontFace: 'Consolas', color: C.black, valign: 'mid', lineSpacingMultiple: 1.32,
  });
  txt(s, 'Verified by kernel.\nOpaque to the reader.', 0.65, 5.08, 3.95, 0.70, 14, { bold: true, color: C.ink });

  // Center directional bridge
  arrowH(s, 4.82, 3.50, 5.88, C.ruleDark, 2.0);
  txt(s, 'CST', 4.82, 3.08, 1.06, 0.34, 12.5, { bold: true, color: C.muted, align: 'center' });

  // Right: 3 quiet architectural strata (monochrome + whisper-slate emphasis)
  txt(s, 'THREE-LAYER ARCHITECTURE', 6.12, 1.72, 6.50, 0.28, 10, { bold: true, color: C.muted, charSpacing: 1.0 });

  const strata = [
    { y: 2.12, fill: C.black, fg: C.white, border: C.black, tag: 'FIXED', title: 'Mathlib4 ProofRecord', sub: 'SHA-256 hash · scopes · axioms' },
    { y: 3.36, fill: C.accentBg, fg: C.accent, border: C.accent, tag: 'OPEN', title: 'AI Exposition & World', sub: 'Formal proof prose · visual mapping · limits' },
    { y: 4.60, fill: C.surface, fg: C.ink, border: C.rule, tag: 'SAFE', title: '2-Page PDF + v1 SVG', sub: 'Monochrome LaTeX · 8 SVG tools · ToolRequests' },
  ];
  strata.forEach((st) => {
    flatRect(s, 6.12, st.y, 1.38, 1.02, st.fill, st.border, 0.9);
    txt(s, st.tag, 6.12, st.y + 0.04, 1.38, 0.94, 13, { bold: true, color: st.fg, align: 'center', valign: 'mid', charSpacing: 1.0 });
    flatRect(s, 7.50, st.y, 5.18, 1.02, C.white, C.rule, 0.9);
    txt(s, st.title, 7.74, st.y + 0.16, 4.75, 0.36, 16, { bold: true, color: C.black });
    txt(s, st.sub, 7.74, st.y + 0.56, 4.75, 0.34, 12, { color: C.muted });
  });

  txt(s, 'Shneiderman (2007) Creativity Support  ·  Nakakoji (2006) Dumbbells & Skis', 0.65, 6.26, 12.03, 0.32, 11.5, { color: C.muted });

  s.addNotes(
    'SLIDE 02 — CORE IDEA & CST FRAMING (0:55)\n' +
    '- Lean 4 proves theorems while compressing mathematical insight behind terse tactics like `compl_sup` or `simp only`.\n' +
    '- Framing via Shneiderman (2007): explanation authoring is an ill-defined creative task. Via Nakakoji (2006), the tool acts as Dumbbells (helping readers internalize why hypotheses matter) and Skis (exploring formal expositions and worlds impossible to hand-craft).\n' +
    '- Unlike Paperproof (fixed proof tree) or LeanTutor (proof authoring), our input proof already exists. We fix the formal math (SHA-256 ProofRecord), leave the explanation open, and enforce safe deterministic outputs (monochrome <= 2-page PDFs + 8-primitive SVG + logged ToolRequests).'
  );
}

// =========================================================================
// SLIDE 03 — WORKING PROTOTYPE (PURE ARCHITECTURE DIAGRAM + 4 CLEAN MODES)
// =========================================================================
{
  const s = addSwissSlide('Prototype', 'Working pipeline & 4-mode local studio', 3);

  // Clean monochrome + whisper-slate pipeline diagram
  const nodes = [
    { x: 0.65, w: 2.10, fill: C.white, border: C.rule, fg: C.black, subFg: C.muted, t: 'ProofRecord', s: 'Mathlib4 JSON' },
    { x: 3.30, w: 2.15, fill: C.accentBg, border: C.accent, fg: C.accent, subFg: C.ink, t: 'LLM Draft', s: 'v1 → critique → v2' },
    { x: 6.00, w: 2.25, fill: C.white, border: C.rule, fg: C.black, subFg: C.muted, t: 'Validator Gate', s: 'Hash · IDs · Scopes' },
    { x: 8.85, w: 3.83, fill: C.black, border: C.black, fg: C.white, subFg: C.slateLt, t: '2-Page PDF + Studio', s: 'LaTeX PDF · 8 SVG tools' },
  ];
  nodes.forEach((n, i) => {
    flatRect(s, n.x, 1.88, n.w, 1.18, n.fill, n.border, 1.0);
    txt(s, n.t, n.x + 0.14, 2.04, n.w - 0.28, 0.40, 15, { bold: true, color: n.fg, align: 'center', valign: 'mid' });
    txt(s, n.s, n.x + 0.14, 2.50, n.w - 0.28, 0.36, 11.5, { color: n.subFg, align: 'center', valign: 'mid' });
    if (i < 3) arrowH(s, n.x + n.w + 0.08, 2.47, nodes[i + 1].x - 0.08, C.slate, 1.6);
  });

  // Subtle muted-oxblood 1-step schema repair feedback loop
  ruleV(s, 7.12, 3.06, 0.56, C.alert, 1.2);
  ruleH(s, 4.38, 3.62, 2.74, C.alert, 1.2);
  s.addShape(S.line, { x: 4.38, y: 3.06, w: 0, h: 0.56, flipV: true, line: { color: C.alert, width: 1.2, endArrowType: 'triangle' } });
  txt(s, 'Reject → bounded 1-step repair', 4.46, 3.68, 2.75, 0.28, 10.5, { bold: true, color: C.alert, align: 'center' });

  // Bottom 4 modes — ultra-crisp visual index
  ruleH(s, 0.65, 4.30, 12.03, C.rule, 1.0);
  txt(s, 'python -m backend.server   ·   http://127.0.0.1:8000   ·   7/7 TESTS PASS', 0.65, 4.46, 12.03, 0.30, 10.5, {
    fontFace: 'Consolas', bold: true, color: C.muted,
  });

  const modes = [
    ['01', 'Studio Explorer', 'Formal PDF + SVG links'],
    ['02', 'Astra vs. Terra', 'Side-by-side + metrics'],
    ['03', 'Qwen 0.8B Case', 'Baseline failure record'],
    ['04', 'Human Study', 'Blinded 0–6 protocol'],
  ];
  modes.forEach(([num, title, sub], i) => {
    const x = 0.65 + i * 3.06;
    if (i > 0) ruleV(s, x - 0.16, 5.04, 1.56, C.rule, 0.75);
    txt(s, num, x, 5.04, 0.90, 0.52, 26, { bold: true, color: C.accent });
    txt(s, title, x, 5.66, 2.76, 0.36, 15.5, { bold: true, color: C.black });
    txt(s, sub, x, 6.06, 2.76, 0.40, 12.5, { color: C.muted });
  });

  s.addNotes(
    'SLIDE 03 — WORKING PROTOTYPE (1:00)\n' +
    '- Zero external server installs: pure Python 3 stdlib backend serves the 4-mode workbench and compiled PDFs.\n' +
    '- Highlight the muted repair loop: the deterministic validator checks SHA-256 proof hashes, Lean reference IDs, hypothesis scopes, and v1 SVG tool bounds. Invalid output is blocked from rendering and given at most 1 bounded repair pass.\n' +
    '- Walk briefly through the 4 live tabs we can demo: Explorer, Astra vs Terra, Qwen 0.8B Case, and Human Study.'
  );
}

// =========================================================================
// SLIDE 04 — 3-TIER COMPACT PROOF LADDER (ASCENDING VISUAL STAIRCASE)
// =========================================================================
{
  const s = addSwissSlide('Proof Ladder', 'Three Mathlib4 proofs — rising depth, ≤ 9 lines', 4);

  const tiers = [
    {
      num: '01', lvl: 'TRIVIAL', lines: 2, barH: 0.24, barCol: 'D9DEE4',
      title: 'De Morgan', decl: 'Set.compl_union',
      code: 'theorem compl_union (s t : Set α) :\n  (s ∪ t)ᶜ = sᶜ ∩ tᶜ :=\n  compl_sup',
      focus: 'Boolean algebra delegation',
      who: '1st-year undergrad',
    },
    {
      num: '02', lvl: 'COLLEGE-HARD', lines: 8, barH: 0.56, barCol: C.accentLt,
      title: 'Preconnected IVT', decl: 'intermediate_value_univ₂',
      code: 'obtain ⟨x, _, hfg, hgf⟩ :=\n  isPreconnected_closed_iff.1 …\n  (isClosed_le hf hg) (isClosed_le hg hf)\n  (fun _ _ => le_total _ _) ⟨a,…⟩ ⟨b,…⟩\nexact ⟨x, le_antisymm hfg hgf⟩',
      focus: 'Closed cover · no bisection',
      who: 'College math student',
    },
    {
      num: '03', lvl: 'PROFESSOR-HARD', lines: 9, barH: 0.90, barCol: C.accent,
      title: 'Tychonoff', decl: 'isCompact_pi_infinite',
      code: 'simp only [isCompact_iff_ultrafilter_le_nhds,\n  nhds_pi, le_pi, le_principal_iff]\nrefine fun i => h i (f.map _) (mem_map.2 …)\nchoose x hx using this\nexact ⟨x, …⟩',
      focus: 'Ultrafilters + Axiom of Choice',
      who: 'Math faculty / PhD',
    },
  ];

  tiers.forEach((tr, i) => {
    const x = 0.65 + i * 4.10;
    if (i > 0) ruleV(s, x - 0.18, 1.66, 5.04, C.rule, 0.75);

    // Subtle tonal difficulty staircase bar
    flatRect(s, x, 2.60 - tr.barH, 0.42, tr.barH, tr.barCol);
    txt(s, `${tr.num} · ${tr.lvl}`, x + 0.58, 1.72, 3.16, 0.28, 10, { bold: true, color: i === 2 ? C.accent : C.muted, charSpacing: 0.8 });
    txt(s, tr.title, x + 0.58, 2.02, 3.16, 0.40, 20, { bold: true, color: C.black });
    txt(s, `${tr.lines} lines  ·  ${tr.decl}`, x, 2.74, 3.74, 0.28, 10.5, { fontFace: 'Consolas', color: C.muted });

    flatRect(s, x, 3.10, 3.74, 2.10, C.surface, C.rule, 0.7);
    txt(s, tr.code, x + 0.14, 3.20, 3.46, 1.90, 9.0, { fontFace: 'Consolas', color: C.black, valign: 'mid', lineSpacingMultiple: 1.2 });

    txt(s, tr.focus, x, 5.44, 3.74, 0.38, 15, { bold: true, color: C.black });
    txt(s, tr.who, x, 5.88, 3.74, 0.34, 12.5, { color: C.muted });
  });

  s.addNotes(
    'SLIDE 04 — THREE-TIER PROOF LADDER (1:00)\n' +
    '- All three proofs are verbatim Mathlib4 (commit c2eaf80) and <= 9 lines so participants examine conceptual difficulty without reading fatigue.\n' +
    '- Tier 1 (2 lines): Set.compl_union — opaque 1-word compl_sup delegation.\n' +
    '- Tier 2 (8 lines): intermediate_value_univ₂ — proves IVT WITHOUT bisection or suprema, using two closed covering sets on a PreconnectedSpace (isClosed_le, le_total, le_antisymm).\n' +
    '- Tier 3 (9 lines): isCompact_pi_infinite — Tychonoff via ultrafilter pushforward (Ultrafilter.map), nhds_pi/le_pi, and Classical.choose.'
  );
}

// =========================================================================
// SLIDE 05 — QWEN3.5-0.8B FAILED BASELINE (CLEAN MONOCHROME + QUIET ALERT)
// =========================================================================
{
  const s = addSwissSlide('Failed Baseline', 'Qwen3.5-0.8B disqualified on higher proofs', 5);

  ruleV(s, 4.75, 1.62, 5.06, C.rule, 1.0);

  // Left: Calm architectural charcoal 0.8B figure (no loud crimson block!)
  txt(s, '0.8B', 0.62, 1.75, 3.85, 1.35, 72, { bold: true, color: C.black });
  txt(s, 'Qwen3.5-0.8B', 0.65, 3.24, 3.85, 0.42, 20, { bold: true, color: C.ink });
  txt(s, 'Course brief baseline (p. 3)\nUnfair to the research goal', 0.65, 3.74, 3.85, 0.72, 14, { color: C.muted, lineSpacingMultiple: 1.3 });
  txt(s, 'Qualitative rejection only\nZero fabricated scores', 0.65, 5.90, 3.85, 0.64, 12, { italic: true, color: C.alert, lineSpacingMultiple: 1.25 });

  // Right: Quiet outlined status squares (zero screaming red paint buckets!)
  const fails = [
    ['!', 'Tier 1 · Sets', 'Fragile IDs & layout', false],
    ['×', 'Tier 2 · IVT', 'Hallucinated bisection', true],
    ['×', 'Tier 3 · Tychonoff', 'Structural collapse', true],
  ];
  fails.forEach(([sym, tier, msg, isFail], i) => {
    const y = 1.76 + i * 1.12;
    ruleH(s, 5.20, y, 7.48, C.rule, 0.7);
    flatRect(s, 5.20, y + 0.24, 0.52, 0.52, isFail ? C.alertBg : C.surface, isFail ? C.alert : C.rule, 0.9);
    txt(s, sym, 5.20, y + 0.24, 0.52, 0.52, 20, { bold: true, color: isFail ? C.alert : C.muted, align: 'center', valign: 'mid' });
    txt(s, tier, 5.98, y + 0.26, 2.80, 0.46, 16, { bold: true, color: C.black, valign: 'mid' });
    txt(s, msg, 8.90, y + 0.26, 3.78, 0.46, 15.5, { bold: isFail, color: isFail ? C.alert : C.muted, valign: 'mid' });
  });

  // Clean pivot into Controlled Replacement Pair (whisper-slate highlight, no loud blue fill)
  ruleH(s, 5.20, 5.24, 7.48, C.ruleDark, 1.0);
  txt(s, 'FAIR CONTROLLED COMPARISON', 5.20, 5.42, 7.48, 0.28, 10, { bold: true, color: C.muted, charSpacing: 1.0 });

  flatRect(s, 5.20, 5.84, 3.45, 0.78, C.white, C.rule, 1.0);
  txt(s, 'GPT-6.1 Terra  ·  medium', 5.20, 5.86, 3.45, 0.74, 15, { bold: true, color: C.ink, align: 'center', valign: 'mid' });

  txt(s, 'vs.', 8.70, 5.86, 0.55, 0.74, 14, { bold: true, color: C.muted, align: 'center', valign: 'mid' });

  flatRect(s, 9.30, 5.84, 3.38, 0.78, C.accentBg, C.accent, 1.1);
  txt(s, 'GPT-6.2 Astra  ·  xhigh', 9.30, 5.86, 3.38, 0.74, 15, { bold: true, color: C.accent, align: 'center', valign: 'mid' });

  s.addNotes(
    'SLIDE 05 — QWEN3.5-0.8B FAILED BASELINE (0:55)\n' +
    '- Page 3 of the course brief suggested starting with Qwen3.5-0.8B for laptop prototyping.\n' +
    '- Exploratory tests showed Qwen3.5-0.8B could not reliably preserve formal Lean IDs on Tier 1, ignored Mathlib’s closed-set preconnectedness proof on Tier 2 (hallucinating calculus bisection), and collapsed structurally on Tier 3 Tychonoff ultrafilters.\n' +
    '- Keeping it would make our study unfair to the actual research question — so we document it qualitatively with zero fabricated numbers and compare GPT-6.1 Terra (medium) against GPT-6.2 Astra (xhigh).'
  );
}

// =========================================================================
// SLIDE 06 — QUANTITATIVE RESULTS (TUFTE-CLEAN MONOCHROME + SLATE CHARTS)
// =========================================================================
{
  const s = addSwissSlide('Benchmark Data', 'Terra (medium) vs. Astra (xhigh) — 6 isolated runs', 6);

  ruleV(s, 3.65, 1.60, 5.12, C.rule, 1.0);

  // Left: 3 crisp numbers — only the hero +92% carries the muted slate accent
  const stats = [
    { y: 1.66, big: '3/3', col: C.black, lbl: 'Astra 1st-pass gate', sub: 'Terra: 2/3 → 1-repair' },
    { y: 3.46, big: '+92%', col: C.accent, lbl: 'Astra v1→v2 depth', sub: 'Terra: +10%' },
    { y: 5.26, big: '100%', col: C.black, lbl: 'Astra Lean coverage', sub: 'Terra: 87.5% Tier 3' },
  ];
  stats.forEach((st, i) => {
    if (i > 0) ruleH(s, 0.65, st.y - 0.16, 2.72, C.rule, 0.7);
    txt(s, st.big, 0.65, st.y, 2.85, 0.74, 42, { bold: true, color: st.col });
    txt(s, st.lbl, 0.65, st.y + 0.78, 2.85, 0.30, 13, { bold: true, color: C.black });
    txt(s, st.sub, 0.65, st.y + 1.10, 2.85, 0.28, 11.5, { color: C.muted });
  });

  // Right: Two serene monochrome-to-slate native PowerPoint charts
  s.addChart(
    pptx.ChartType.bar,
    [
      { name: 'Terra v1', labels: ['Tier 1', 'Tier 2', 'Tier 3'], values: [t1Terra.initialOperationCount, t2Terra.initialOperationCount, t3Terra.initialOperationCount] },
      { name: 'Terra v2', labels: ['Tier 1', 'Tier 2', 'Tier 3'], values: [t1Terra.revisedOperationCount, t2Terra.revisedOperationCount, t3Terra.revisedOperationCount] },
      { name: 'Astra v1', labels: ['Tier 1', 'Tier 2', 'Tier 3'], values: [t1Astra.initialOperationCount, t2Astra.initialOperationCount, t3Astra.initialOperationCount] },
      { name: 'Astra v2', labels: ['Tier 1', 'Tier 2', 'Tier 3'], values: [t1Astra.revisedOperationCount, t2Astra.revisedOperationCount, t3Astra.revisedOperationCount] },
    ],
    {
      x: 3.92, y: 1.62, w: 4.35, h: 5.08,
      barDir: 'col',
      barGrouping: 'clustered',
      showTitle: true,
      title: 'Visual Plan Ops (v1 → v2)',
      titleFontFace: 'Arial', titleFontSize: 13, titleColor: C.black,
      chartColors: ['DCE0E5', '9BA3AE', C.accentLt, C.accent],
      showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0',
      dataLabelFontFace: 'Arial', dataLabelFontSize: 10, dataLabelColor: C.ink,
      showLegend: true, legendPos: 'b', legendFontFace: 'Arial', legendFontSize: 10,
      catAxisLabelFontFace: 'Arial', catAxisLabelFontSize: 11, catAxisLabelColor: C.black,
      valAxisLabelFontFace: 'Arial', valAxisLabelFontSize: 10, valAxisLabelColor: C.muted,
      valAxisMaxVal: 30,
      valGridLine: { color: 'E7EAEE', size: 0.5 }, catGridLine: { style: 'none' },
    }
  );

  s.addChart(
    pptx.ChartType.bar,
    [
      { name: 'Terra (med)', labels: ['Maps', 'Claims', 'Steps', 'Probes'], values: [aggTerra.avgCorrespondenceCount, aggTerra.avgClaimCount, aggTerra.avgStepCount, aggTerra.avgProbeCount] },
      { name: 'Astra (xhigh)', labels: ['Maps', 'Claims', 'Steps', 'Probes'], values: [aggAstra.avgCorrespondenceCount, aggAstra.avgClaimCount, aggAstra.avgStepCount, aggAstra.avgProbeCount] },
    ],
    {
      x: 8.42, y: 1.62, w: 4.26, h: 5.08,
      barDir: 'col',
      barGrouping: 'clustered',
      showTitle: true,
      title: 'Mean Grounding Depth (v2)',
      titleFontFace: 'Arial', titleFontSize: 13, titleColor: C.black,
      chartColors: ['A5ADB7', C.accent],
      showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0.0',
      dataLabelFontFace: 'Arial', dataLabelFontSize: 10, dataLabelColor: C.ink,
      showLegend: true, legendPos: 'b', legendFontFace: 'Arial', legendFontSize: 10,
      catAxisLabelFontFace: 'Arial', catAxisLabelFontSize: 11, catAxisLabelColor: C.black,
      valAxisLabelFontFace: 'Arial', valAxisLabelFontSize: 10, valAxisLabelColor: C.muted,
      valAxisMaxVal: 10,
      valGridLine: { color: 'E7EAEE', size: 0.5 }, catGridLine: { style: 'none' },
    }
  );

  s.addNotes(
    'SLIDE 06 — QUANTITATIVE BENCHMARK RESULTS (1:15)\n' +
    '- Every number comes straight from runs/summary.json across 6 isolated runs.\n' +
    '- Point to the deep-slate jump on the left chart: both models start around 13 ops in draft v1, but Astra’s extra-high reasoning self-critique nearly doubles visual specificity (+92% to 25 avg ops), while Terra grows only +10% (to 14.7).\n' +
    '- On gate fidelity, Astra passed 3/3 on first pass (0 errors), while Terra failed Tier 1 (6 missing singular proofRefs on probes) and was rescued by 1 bounded schema repair. On Tier 3 Tychonoff, Terra missed expr_product_set (87.5% vs Astra’s 100%).'
  );
}

// =========================================================================
// SLIDE 07 — QUALITATIVE WORLDS (3-SECOND SCANNABLE MATRIX, NO SENTENCES!)
// =========================================================================
{
  const s = addSwissSlide('Qualitative Findings', 'Six non-templated worlds — reasoning depth gap', 7);

  ruleH(s, 0.65, 1.62, 12.03, C.ruleDark, 1.2);
  txt(s, 'TIER', 0.65, 1.74, 2.00, 0.30, 10.5, { bold: true, color: C.black, charSpacing: 1.0 });
  txt(s, 'GPT-6.1 TERRA (MEDIUM)', 2.90, 1.74, 4.65, 0.30, 10.5, { bold: true, color: C.muted, charSpacing: 1.0 });
  txt(s, 'GPT-6.2 ASTRA (XHIGH)', 7.82, 1.74, 4.86, 0.30, 10.5, { bold: true, color: C.accent, charSpacing: 1.0 });
  ruleH(s, 0.65, 2.12, 12.03, C.ruleDark, 0.8);

  const rows = [
    {
      y: 2.38, tier: '01 · Sets',
      tW: 'Inspection desk', tSub: '6 probe errors → 1-repair', tCol: C.alert,
      aW: 'Library catalogue', aSub: '4 truth rows · compl_sup step',
    },
    {
      y: 3.92, tier: '02 · IVT',
      tW: 'Preconnected park', tSub: 'Familiar metaphor · 16 ops', tCol: C.muted,
      aW: 'Double-entry register', aSub: '3-page separation · hfg / hgf',
    },
    {
      y: 5.46, tier: '03 · Tychonoff',
      tW: 'Projection workbench', tSub: '87.5% cov. (missed product set)', tCol: C.alert,
      aW: 'Two-sided query ledger', aSub: '100% cov. · ∀∃→∃∀ + maximality probe',
    },
  ];

  rows.forEach((r, i) => {
    if (i > 0) ruleH(s, 0.65, r.y - 0.24, 12.03, C.rule, 0.7);
    txt(s, r.tier, 0.65, r.y + 0.04, 2.00, 0.44, 16, { bold: true, color: C.black });

    txt(s, r.tW, 2.90, r.y, 4.65, 0.40, 18, { bold: true, color: C.ink });
    txt(s, r.tSub, 2.90, r.y + 0.46, 4.65, 0.36, 13, { color: r.tCol });

    txt(s, r.aW, 7.82, r.y, 4.86, 0.40, 18, { bold: true, color: C.accent });
    txt(s, r.aSub, 7.82, r.y + 0.46, 4.86, 0.36, 13, { color: C.ink });
  });

  s.addNotes(
    'SLIDE 07 — QUALITATIVE DEEP-DIVE (1:15)\n' +
    '- Notice first: 6 completely different worlds across 6 runs — proving our open-world contract avoids fixed templates.\n' +
    '- Tier 1: Terra forgot singular proofRef on 6 probe options (caught by gate, fixed by 1-repair) and had minor JSON Unicode corruption. Astra spotted in v2 that a single "neither" case cannot separate AND vs OR, adding all 4 rows and a dedicated compl_sup step.\n' +
    '- Tier 2: Terra leaned on a park metaphor, whereas Astra invented a 3-page Double-Entry Field Register explicitly proving why disjoint closed covers separate X before applying le_antisymm.\n' +
    '- Tier 3: Terra missed expr_product_set (87.5%); Astra hit 100% and explicitly linked inverse-image complement preservation to ultrafilter maximality plus the ∀∃→∃∀ quantifier jump at choose.'
  );
}

// =========================================================================
// SLIDE 08 — FORMAL 2-PAGE PAPER SHOWCASE (HERO GALLERY SPREAD!)
// =========================================================================
{
  const s = addSwissSlide('Formal Paper Output', 'Lean 4 code → monochrome 2-page LaTeX PDFs', 8);

  ruleV(s, 4.68, 1.54, 5.20, C.rule, 1.0);

  // Left: Minimal visual equation: 9 lines ↓ 2 pp
  txt(s, '9 lines', 0.65, 1.60, 3.65, 0.66, 34, { bold: true, color: C.black });
  txt(s, 'Mathlib4 Lean 4', 0.65, 2.24, 3.65, 0.30, 12.5, { fontFace: 'Consolas', color: C.muted });

  arrowV(s, 1.35, 2.70, 3.30, C.slate, 1.8);

  txt(s, '2 pp', 0.65, 3.40, 3.65, 1.00, 52, { bold: true, color: C.accent });
  txt(s, '6 / 6 PDFs verified ≤ 2 pp', 0.65, 4.46, 3.65, 0.34, 13.5, { bold: true, color: C.black });

  ruleH(s, 0.65, 4.98, 3.55, C.rule, 0.7);
  txt(s, 'Computer Modern · KaTeX\nTheorem · Proof · Remarks\nBooktabs Lean alignment\nZero color clutter', 0.65, 5.16, 3.65, 1.48, 13, {
    color: C.muted, lineSpacingMultiple: 1.42,
  });

  // Right: Exact A4 (0.7071) dominant gallery spread with fine museum framing
  flatRect(s, 5.10, 1.54, 3.60, 5.08, C.white, C.rule, 0.9);
  s.addImage({
    path: path.join(__dirname, 'assets', 'paper-tychonoff-p1.png'),
    x: 5.12, y: 1.56, w: 3.56, h: 5.04,
  });

  flatRect(s, 9.08, 1.54, 3.60, 5.08, C.white, C.rule, 0.9);
  s.addImage({
    path: path.join(__dirname, 'assets', 'paper-tychonoff-p2.png'),
    x: 9.10, y: 1.56, w: 3.56, h: 5.04,
  });

  txt(s, 'Page 1 · Theorem, Lemma & Proof', 5.10, 6.66, 3.60, 0.24, 10, { color: C.muted, align: 'center' });
  txt(s, 'Page 2 · Remarks, Lean Table & Refs', 9.08, 6.66, 3.60, 0.24, 10, { color: C.muted, align: 'center' });

  s.addNotes(
    'SLIDE 08 — FROM LEAN CODE TO FORMAL 2-PAGE PAPERS (1:00)\n' +
    '- Let the actual rendered pages do the talking! Both GPT-6.1 Terra (medium) and GPT-6.2 Astra (xhigh) generated dedicated formal mathematical manuscripts for all 3 tiers.\n' +
    '- Our typesetter compiles them offline via KaTeX Computer Modern into pure black-and-white A4 PDFs — strictly verified <= 2 pages via PyMuPDF across all 6 runs.\n' +
    '- Notice the genuine academic math structure: Abstract, Preliminaries, italicized Theorem 1 & Lemma 1, continuous prose Proof with displayed equations and tombstone, formal counterexample Remarks (indiscrete topology, partial order on R^2, box topology on R^N), booktabs Lean alignment, and numbered references.'
  );
}

// =========================================================================
// SLIDE 09 — HUMAN STUDY PROTOCOL (CLEAN MONOCHROME + HARMONIOUS SLATE BAR)
// =========================================================================
{
  const s = addSwissSlide('Human Study', 'Blinded evaluation: understanding ≠ preference', 9);

  // Top horizontal 3-stage study flow (quiet light boxes, zero loud solid fill!)
  const steps = [
    ['01', 'Consent', 'Opt-in · zero PII', false],
    ['02', '3 Compact Proofs', 'Blinded arms A / B / C', true],
    ['03', 'Timed Export', 'Anonymized JSON', false],
  ];
  steps.forEach(([n, t, sub, hi], i) => {
    const x = 0.65 + i * 4.25;
    flatRect(s, x, 1.72, 3.55, 1.18, hi ? C.accentBg : C.white, hi ? C.accent : C.rule, 1.0);
    txt(s, n, x + 0.18, 1.88, 0.72, 0.86, 28, { bold: true, color: hi ? C.accent : C.muted, valign: 'mid' });
    txt(s, t, x + 0.96, 1.92, 2.45, 0.36, 15.5, { bold: true, color: hi ? C.accent : C.black });
    txt(s, sub, x + 0.96, 2.34, 2.45, 0.34, 12, { color: hi ? C.ink : C.muted });
    if (i < 2) arrowH(s, x + 3.66, 2.31, x + 4.14, C.slate, 1.6);
  });

  ruleH(s, 0.65, 3.36, 12.03, C.rule, 1.0);

  // Bottom visual contrast: [0–6 Understanding Meter]  ≠  [1–5 Subjective]
  txt(s, 'OBJECTIVE RUBRIC (BLIND-SCORED)', 0.65, 3.58, 6.20, 0.28, 10, { bold: true, color: C.muted, charSpacing: 1.0 });

  // Harmonious single-family slate tonal gradient (zero clashing blue/black/gray!)
  const segs = [
    { x: 0.65, fill: C.accent, t: 'Assumptions', pts: '0–2' },
    { x: 2.85, fill: C.slateMid, t: 'Key Inference', pts: '0–2' },
    { x: 5.05, fill: C.slate, t: 'Transfer', pts: '0–2' },
  ];
  segs.forEach((sg) => {
    flatRect(s, sg.x, 4.02, 2.12, 1.12, sg.fill);
    txt(s, sg.pts, sg.x, 4.14, 2.12, 0.44, 22, { bold: true, color: C.white, align: 'center' });
    txt(s, sg.t, sg.x, 4.62, 2.12, 0.36, 12.5, { bold: true, color: C.white, align: 'center' });
  });
  txt(s, 'Total 0–6 per proof  ·  e.g., box topology breaks nhds_pi', 0.65, 5.34, 6.50, 0.34, 12.5, { color: C.muted });

  // Authoritative charcoal ≠ symbol (calm, not screaming red!)
  txt(s, '≠', 7.42, 4.04, 1.05, 1.10, 56, { bold: true, color: C.black, align: 'center', valign: 'mid' });

  // Right: Subjective ratings + calm pending status
  txt(s, 'SEPARATE OBSERVATIONS', 8.70, 3.58, 3.98, 0.28, 10, { bold: true, color: C.muted, charSpacing: 1.0 });
  txt(s, '1–5', 8.70, 3.96, 3.98, 0.68, 40, { bold: true, color: C.ink });
  txt(s, 'Confidence & Clarity\nTests illusion of understanding', 8.70, 4.74, 3.98, 0.64, 13, { color: C.muted, lineSpacingMultiple: 1.25 });

  txt(s, 'Status: Ready in studio · pilot recruitment pending', 0.65, 6.26, 12.03, 0.32, 12, { italic: true, color: C.muted });

  s.addNotes(
    'SLIDE 09 — HUMAN STUDY PROTOCOL (0:55)\n' +
    '- The built-in Human Study tab enforces explicit consent (API returns HTTP 400 without it) and counterbalances each participant blindly across Reviewed Text, Terra, and Astra.\n' +
    '- Objective understanding is scored blind 0–6 (Assumptions 0–2, Key Inference 0–2, Transfer 0–2 — e.g., asking what breaks in Tychonoff under the box topology).\n' +
    '- Confidence and clarity (1–5) stay strictly separate so we detect persuasive-but-shallow outputs. Recruitment runs next week; no learner scores are claimed yet.'
  );
}

// =========================================================================
// SLIDE 10 — LIMITATIONS & TIMELINE (VISUAL HORIZONTAL TIMELINE + 4 PILLARS)
// =========================================================================
{
  const s = addSwissSlide('Roadmap & Scope', 'Two weeks to December 23 — honest boundaries', 10);

  // Top: Clean horizontal Swiss milestone timeline
  txt(s, 'DELIVERY TIMELINE', 0.65, 1.66, 5.0, 0.28, 10, { bold: true, color: C.muted, charSpacing: 1.0 });
  ruleH(s, 0.90, 2.52, 11.45, C.ruleDark, 1.4);

  const stops = [
    ['Dec 7', 'Slides (30%)', true],
    ['Dec 9/11', 'Live Demo', false],
    ['Dec 12–18', 'Human Pilot', false],
    ['Dec 19–22', 'Paper Audit', false],
    ['Dec 23', 'Report (50%)', true],
  ];
  stops.forEach(([dt, lbl, hi], i) => {
    const cx = 1.25 + i * 2.68;
    dot(s, cx, 2.52, hi ? 0.26 : 0.18, hi ? C.accent : C.bg, C.ruleDark, 1.5);
    txt(s, dt, cx - 0.95, 2.82, 1.90, 0.34, 14, { bold: true, color: hi ? C.accent : C.black, align: 'center' });
    txt(s, lbl, cx - 1.05, 3.18, 2.10, 0.34, 12.5, { color: C.muted, align: 'center' });
  });

  // Bottom: 4 crisp limitation columns (calm monochrome!)
  ruleH(s, 0.65, 4.10, 12.03, C.rule, 1.0);
  txt(s, 'KEY LIMITATIONS', 0.65, 4.28, 5.0, 0.28, 10, { bold: true, color: C.muted, charSpacing: 1.0 });

  const lims = [
    ['Cached Lean', 'Pinned commit c2eaf80\nNo local InfoTree yet'],
    ['Gate ≠ Prose', 'Structural check only\nExpert review required'],
    ['Local Search', 'Bounded v1 → v2 loop\nNot a global optimum'],
    ['0.8B Floor', 'Small models collapse\nPilot n pending'],
  ];
  lims.forEach(([head, sub], i) => {
    const x = 0.65 + i * 3.06;
    if (i > 0) ruleV(s, x - 0.16, 4.78, 1.72, C.rule, 0.75);
    txt(s, head, x, 4.82, 2.76, 0.38, 17, { bold: true, color: C.black });
    txt(s, sub, x, 5.30, 2.76, 0.85, 12.5, { color: C.muted, lineSpacingMultiple: 1.35 });
  });

  s.addNotes(
    'SLIDE 10 — LIMITATIONS & ROADMAP (0:55)\n' +
    '- Walk across the timeline: Dec 7 slides submitted, Dec 9/11 live demo, Dec 12–18 consenting pilot (6–12 readers) & blind scoring, Dec 19–22 final report & reproducibility audit, Dec 23 23:59 submission.\n' +
    '- State the 4 honest limitations clearly: pinned Mathlib4 cache rather than live local Lean 4 InfoTree; structural validation does not certify prose; bounded revision cannot certify a global optimum; 0.8B local models hit a capacity floor and human pilot runs next week.\n' +
    '- Mention future work verbally: live ProofWidgets4 exporter, implementing logged ToolRequests, and tangible physical proof pieces.'
  );
}

// =========================================================================
// SLIDE 11 — SOURCES & AI DISCLOSURE (CLEAN MINIMAL CLOSING)
// =========================================================================
{
  const s = addSwissSlide('Sources & Ethics', 'References & Generative AI disclosure', 11);

  ruleV(s, 6.48, 1.62, 5.08, C.rule, 0.8);

  // Left: Compact 2-column numbered reference links
  txt(s, 'REFERENCES', 0.65, 1.64, 5.4, 0.28, 10, { bold: true, color: C.muted, charSpacing: 1.0 });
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
    txt(s, label, 0.65 + col * 2.86, 2.18 + row * 0.72, 2.74, 0.40, 12.5, {
      color: C.accent,
      hyperlink: { url },
    });
  });

  // Right: Clean 3-row AI Role Table
  txt(s, 'GENERATIVE AI ROLES', 6.92, 1.64, 5.76, 0.28, 10, { bold: true, color: C.muted, charSpacing: 1.0 });

  const roles = [
    ['Subject Models', 'GPT-6.2 Astra (xhigh) · GPT-6.1 Terra (medium)\n6 isolated visual runs + 6 formal papers'],
    ['Failed Baseline', 'Qwen3.5-0.8B (course brief p. 3)\nDisqualified qualitatively · zero fake scores'],
    ['Dev & Slides', 'Gemini 4 Neon · Codex (Oct proposal)\nPrototype, PDF compiler, tests & slide code'],
  ];
  roles.forEach(([role, detail], i) => {
    const y = 2.14 + i * 1.18;
    ruleH(s, 6.92, y, 5.76, C.rule, 0.7);
    txt(s, role, 6.92, y + 0.16, 1.85, 0.40, 13, { bold: true, color: C.black });
    txt(s, detail, 8.88, y + 0.14, 3.80, 0.86, 12, { color: C.ink, lineSpacingMultiple: 1.28 });
  });

  ruleH(s, 6.92, 5.80, 5.76, C.ruleDark, 0.9);
  txt(s, 'Verbatim Mathlib4 · Real runs/summary.json · Zero fabricated study data', 6.92, 5.96, 5.76, 0.38, 11, {
    bold: true, color: C.muted,
  });

  s.addNotes(
    'SLIDE 11 — SOURCES & AI DISCLOSURE\n' +
    '- Full clickable citations on the left; transparent course-required Generative AI declaration on the right.\n' +
    '- Invite questions and switch live to http://127.0.0.1:8000 to show the formal 2-page PDFs, interactive SVG studio, and live validator rejection test!'
  );
}

const outPath = path.join(__dirname, 'proof-explanation-studio-demo-results.pptx');
pptx.writeFile({ fileName: outPath }).then(() => {
  console.log('Wrote minimalist visual-aid Swiss deck:', outPath);
});
