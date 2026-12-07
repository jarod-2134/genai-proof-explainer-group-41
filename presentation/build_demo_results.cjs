const pptxgen = require('pptxgenjs');
const fs = require('node:fs');
const path = require('node:path');

// Load real measured metrics directly from runs/summary.json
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
pptx.subject = 'Lean 4 to Adaptive Explanations: Prototype, 3-Tier Benchmark, Qwen3.5-0.8B Failure & Study Design';
pptx.lang = 'en-GB';
pptx.theme = { headFontFace: 'Libron', bodyFontFace: 'Libron', lang: 'en-GB' };

const S = pptx.ShapeType;

// Content-informed academic paper & slate palette (6-digit hex only, no '#')
const C = {
  bg: 'F7F7F3',
  white: 'FFFFFF',
  ink: '25343D',
  muted: '52636D',
  border: 'A8BAC6',
  line: '6B8191',
  panel: 'EEF2F4',
  teal: '265D70',
  tealSoft: 'DDE8EF',
  plum: '5B527A',
  plumSoft: 'EEEBF4',
  sage: '2C6745',
  sageSoft: 'E3ECDF',
  ochre: 'A45B2A',
  ochreSoft: 'F6EBE3',
  danger: '9F2D2D',
  dangerSoft: 'FBEAEA',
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
    fontFace: opts.fontFace || 'Libron',
    fontSize: size,
    color: opts.color || C.ink,
    bold: Boolean(opts.bold),
    italic: Boolean(opts.italic),
    align: opts.align || 'left',
    valign: opts.valign || 'top',
    margin: opts.margin !== undefined ? opts.margin : 0,
    lineSpacingMultiple: opts.lineSpacingMultiple || 1.12,
    paraSpaceAfter: opts.paraSpaceAfter !== undefined ? opts.paraSpaceAfter : 0,
    hyperlink: opts.hyperlink,
  });
}

function box(slide, x, y, w, h, fill = C.white, border = C.border, opts = {}) {
  slide.addShape(opts.rounded ? S.roundRect : S.rect, {
    x, y, w, h,
    rectRadius: opts.rounded ? (opts.radius || 0.06) : undefined,
    fill: { color: fill, transparency: opts.transparency || 0 },
    line: { color: border, width: opts.lineWidth || 0.9, dashType: opts.dashed ? 'dash' : 'solid' },
  });
}

function arrowLine(slide, x1, y1, x2, y2, color = C.line, width = 1.6, arrow = true) {
  slide.addShape(S.line, {
    x: Math.min(x1, x2),
    y: Math.min(y1, y2),
    w: Math.max(0.01, Math.abs(x2 - x1)),
    h: Math.max(0.01, Math.abs(y2 - y1)),
    flipH: x2 < x1,
    flipV: y2 < y1,
    line: { color, width, endArrowType: arrow ? 'triangle' : 'none' },
  });
}

function pill(slide, label, x, y, w, h, fill, textColor, border, size = 11) {
  box(slide, x, y, w, h, fill, border || fill, { rounded: true, radius: 0.25 });
  txt(slide, label, x + 0.04, y + 0.02, w - 0.08, h - 0.04, size, {
    color: textColor,
    bold: true,
    align: 'center',
    valign: 'mid',
  });
}

function addContentSlide(title, subtitle, num) {
  const slide = pptx.addSlide();
  slide.background = { color: C.bg };
  txt(slide, title, 0.65, 0.40, 12.03, 0.56, 26, { bold: true, color: C.ink });
  if (subtitle) {
    txt(slide, subtitle, 0.65, 0.98, 12.03, 0.40, 13, { color: C.muted });
  }
  txt(slide, String(num).padStart(2, '0') + ' / 11', 11.78, 7.00, 0.92, 0.30, 11, {
    color: C.muted,
    align: 'right',
    valign: 'mid',
  });
  txt(slide, 'Proof Explanation Studio · 4036GENAIY Demo & Results', 0.65, 7.00, 6.8, 0.30, 11, {
    color: C.muted,
    valign: 'mid',
  });
  return slide;
}

function bulletItems(slide, items, x, y, w, h, size = 13, color = C.ink, spaceAfter = 5) {
  const runs = items.map((item, idx) => ({
    text: item,
    options: {
      bullet: true,
      breakLine: idx < items.length - 1,
      paraSpaceAfter: spaceAfter,
      fontSize: size,
      color,
      fontFace: 'Libron',
    },
  }));
  slide.addText(runs, { x, y, w, h, margin: 0, valign: 'top', lineSpacingMultiple: 1.13 });
}

// =========================================================================
// SLIDE 01 — COVER / TITLE HERO
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.bg };

  // Right framed mathematical plate motif
  box(s, 8.20, 0.68, 4.50, 6.08, C.white, C.border, { rounded: true, radius: 0.03 });
  txt(s, 'Working Prototype Snapshot', 8.50, 0.92, 3.90, 0.36, 14, { bold: true, color: C.teal });

  box(s, 8.50, 1.38, 3.90, 1.16, C.panel, C.border, { rounded: true, radius: 0.04 });
  txt(s, 'theorem isCompact_pi_infinite :\n  (∀ i, IsCompact (s i)) →\n  IsCompact { x | ∀ i, x i ∈ s i }', 8.66, 1.48, 3.58, 0.96, 11, {
    fontFace: 'Consolas',
    color: C.ink,
    valign: 'mid',
  });

  arrowLine(s, 10.45, 2.62, 10.45, 3.06, C.teal, 1.8, true);

  box(s, 8.50, 3.14, 3.90, 1.24, C.plumSoft, C.plum, { rounded: true, radius: 0.04 });
  txt(s, 'Open Explanatory World + v1 SVG', 8.66, 3.24, 3.58, 0.34, 13, { bold: true, color: C.plum });
  txt(s, 'Two-sided query ledger · 26 ops · 5 steps\n3 probes · 100% Lean ref coverage', 8.66, 3.62, 3.58, 0.68, 12, { color: C.ink });

  arrowLine(s, 10.45, 4.46, 10.45, 4.90, C.sage, 1.8, true);

  box(s, 8.50, 4.98, 3.90, 1.50, C.sageSoft, C.sage, { rounded: true, radius: 0.04 });
  txt(s, 'Formal 2-Page PDF + Blind Study', 8.66, 5.10, 3.58, 0.34, 13, { bold: true, color: C.sage });
  txt(s, 'LaTeX-style black-and-white math papers\nStrictly <= 2 pages A4 per proof\n3 compact proofs ready for human study', 8.66, 5.48, 3.58, 0.90, 11.8, { color: C.ink });

  // Left hero typography
  pill(s, '4036GENAIY · Demo & Results', 0.68, 0.78, 2.95, 0.36, C.tealSoft, C.teal, C.border, 11);
  txt(s, 'Proof Explanation\nStudio', 0.65, 1.38, 7.15, 1.65, 42, { bold: true, color: C.ink, lineSpacingMultiple: 1.04 });
  txt(s, 'Turning checked Lean 4 code into interactive visuals and readable <= 2-page mathematical papers.', 0.68, 3.14, 7.05, 0.96, 17, { color: C.muted });

  box(s, 0.68, 4.24, 7.10, 1.56, C.white, C.border, { rounded: true, radius: 0.04 });
  txt(s, 'Primary Research Question', 0.92, 4.38, 6.62, 0.34, 13, { bold: true, color: C.teal });
  txt(s, 'Can an LLM find an optimal, mathematically faithful explanation of a checked Lean 4 proof for a specific reader — and how do model scale and reasoning effort change fidelity from trivial to professor-level proofs?', 0.92, 4.74, 6.62, 0.96, 13, { color: C.ink });

  txt(s, 'Leiden University · Generative AI Research Project · December 2026\nWorking Prototype · 6 Isolated Benchmark Runs · Human Study Ready', 0.68, 6.08, 7.10, 0.68, 12, { color: C.muted });

  s.addNotes(
    'SLIDE 01 — OPENING (0:45)\n' +
    '- Introduce Proof Explanation Studio: our working creative support tool prototype that takes existing, formally verified Lean 4 proofs and uses GenAI to propose inspectable, interactive visual explanations tailored to the reader.\n' +
    '- Highlight our progression since the October proposal: we now have a runnable local prototype, a 3-tier compact Mathlib4 benchmark (Trivial -> College-Hard -> Professor-Hard, all <= 9 lines to avoid examination fatigue), a documented Qwen3.5-0.8B baseline failure case, 6 real controlled runs comparing GPT-6.1 Terra (medium) vs GPT-6.2 Astra (xhigh), and a blinded human evaluation interface ready to run.'
  );
}

// =========================================================================
// SLIDE 02 — PROBLEM & CREATIVE SUPPORT FRAMING
// =========================================================================
{
  const s = addContentSlide(
    'Formal Proof vs. Human Understanding',
    'Framing mathematical explanation authoring as a Creativity Support Tool (Shneiderman 2007; Nakakoji 2006)',
    2
  );

  box(s, 0.65, 1.52, 5.75, 5.20, C.white, C.border, { rounded: true, radius: 0.03 });
  txt(s, 'The Human Understanding Gap', 0.92, 1.72, 5.20, 0.38, 17, { bold: true, color: C.teal });
  bulletItems(s, [
    'Lean 4 certifies logical validity, yet terse tactics (compl_sup, simp only, isPreconnected_closed_iff) compress key ideas.',
    'Creative activity: composing, comparing, and reshaping visual worlds that faithfully explain a fixed formal proof.',
    'Nakakoji Dumbbells: help readers grasp why assumptions (totality, continuity, ultrafilters, Choice) are indispensable.',
    'Nakakoji Skis: explore alternative worlds (catalogues, field registers, query ledgers) impractical to hand-craft.',
    'Distinct from Paperproof (fixed proof-tree display) and LeanTutor (proof authoring): our formal proof already exists.',
  ], 0.92, 2.22, 5.20, 4.30, 12.8, C.ink, 6);

  const layers = [
    {
      y: 1.52, fill: C.tealSoft, stroke: C.teal, title: '1. Fixed Mathematics (ProofRecord)',
      body: 'Pinned Mathlib4 declarations, expressions, scopes, hypotheses, and opaque-compression flags stay immutable and SHA-256 hashed.',
    },
    {
      y: 3.30, fill: C.plumSoft, stroke: C.plum, title: '2. Open Worlds (RepresentationProposal)',
      body: 'No theorem-to-template lookup table. The model chooses a world, explicit correspondence, provenance tags, limits, and alternatives.',
    },
    {
      y: 5.08, fill: C.sageSoft, stroke: C.sage, title: '3. Safe Renderer (RenderPlan + ToolRequest)',
      body: 'Deterministic 8-primitive SVG renderer (zero generated JS execution). Unsupported ideas stay preserved as structured ToolRequests.',
    },
  ];
  layers.forEach((L) => {
    box(s, 6.72, L.y, 5.96, 1.62, L.fill, L.stroke, { rounded: true, radius: 0.04 });
    txt(s, L.title, 6.96, L.y + 0.16, 5.48, 0.38, 14.5, { bold: true, color: L.stroke });
    txt(s, L.body, 6.96, L.y + 0.58, 5.48, 0.92, 12.8, { color: C.ink });
  });

  s.addNotes(
    'SLIDE 02 — PROBLEM & CST FRAMING (1:00)\n' +
    '- Connect directly to course theory: Shneiderman (2007) Creativity Support Tools operate in ill-defined creative spaces — here, there is no single "right" analogy for a proof.\n' +
    '- Using Nakakoji (2006), our studio acts as both Dumbbells (building lasting mathematical intuition) and Skis (letting readers jump across multiple explanatory worlds).\n' +
    '- Emphasize our central design principle: fix the formal mathematics, leave the explanatory world open, and enforce provenance separation (source-derived vs illustrative instance vs alternative argument vs intuition).'
  );
}

// =========================================================================
// SLIDE 03 — WORKING PROTOTYPE & SYSTEM ARCHITECTURE
// =========================================================================
{
  const s = addContentSlide(
    'Working Prototype: Proof Explanation Studio',
    'Zero-dependency Python server + deterministic interactive SVG studio (runs via python -m backend.server)',
    3
  );

  const nodes = [
    { x: 0.65, w: 2.72, fill: C.tealSoft, stroke: C.teal, t: '1. Grounded Corpus', d: '3 pinned Mathlib4 proofs\nSHA-256 ProofRecords\nScopes & opaque flags' },
    { x: 3.74, w: 2.72, fill: C.plumSoft, stroke: C.plum, t: '2. Propose → Revise', d: 'Draft v1 → self-critique\n→ Draft v2 improvement\nOpen worlds & probes' },
    { x: 6.83, w: 2.72, fill: C.ochreSoft, stroke: C.ochre, t: '3. Validation Gate', d: 'Checks hash, IDs, scopes\nBlocks unfaithful renders\nBounded 1-step repair' },
    { x: 9.92, w: 2.76, fill: C.sageSoft, stroke: C.sage, t: '4. Studio & 2-Page PDF', d: '8 deterministic SVG tools\nHover SVG ↔ Lean links\nReadable <= 2-page PDFs' },
  ];
  nodes.forEach((n, idx) => {
    box(s, n.x, 1.52, n.w, 1.58, n.fill, n.stroke, { rounded: true, radius: 0.04 });
    txt(s, n.t, n.x + 0.16, 1.64, n.w - 0.32, 0.36, 14.5, { bold: true, color: n.stroke });
    txt(s, n.d, n.x + 0.16, 2.04, n.w - 0.32, 0.98, 12.2, { color: C.ink });
    if (idx < 3) {
      arrowLine(s, n.x + n.w + 0.04, 2.31, nodes[idx + 1].x - 0.04, 2.31, C.line, 1.8, true);
    }
  });

  box(s, 0.65, 3.38, 12.03, 3.36, C.white, C.border, { rounded: true, radius: 0.03 });
  txt(s, 'Implemented Interactive Workbench (4 Live Modes · All Automated Tests Passing)', 0.92, 3.56, 11.48, 0.38, 15, { bold: true, color: C.ink });

  const tabs = [
    { x: 0.92, title: 'Studio Explorer', color: C.teal, fill: C.tealSoft, body: 'Split formal/visual bench. Hover any SVG shape to highlight Lean lines. Switch v1 vs v2 drafts, toggle probes, or read & download the compiled <= 2-page paper PDF.' },
    { x: 3.85, title: 'Astra vs. Terra', color: C.plum, fill: C.plumSoft, body: 'Side-by-side live SVG rendering of GPT-6.1 Terra (medium) and GPT-6.2 Astra (xhigh) on the same theorem, plus a deterministic cross-tier metrics matrix.' },
    { x: 6.78, title: 'Qwen3.5-0.8B Case', color: C.ochre, fill: C.ochreSoft, body: 'Documents why the course brief’s 0.8B baseline was excluded across Tiers 1–3 and how it shaped our fair controlled reasoning study.' },
    { x: 9.71, title: 'Human Study Mode', color: C.sage, fill: C.sageSoft, body: 'Ready-to-run blinded participant workflow: consent gate, counterbalance arms A/B/C, timer, 0–6 understanding prompts, separate confidence/clarity ratings, JSON export.' },
  ];
  tabs.forEach((tb) => {
    box(s, tb.x, 4.08, 2.72, 2.44, tb.fill, C.border, { rounded: true, radius: 0.04 });
    txt(s, tb.title, tb.x + 0.16, 4.22, 2.40, 0.36, 14, { bold: true, color: tb.color });
    txt(s, tb.body, tb.x + 0.16, 4.62, 2.40, 1.80, 11.6, { color: C.ink });
  });

  s.addNotes(
    'SLIDE 03 — PROTOTYPE ARCHITECTURE (1:00)\n' +
    '- Walk through the live demo architecture: everything runs locally with zero external installs via `python -m backend.server`.\n' +
    '- Emphasize safety & mathematical discipline: the backend validator owns render acceptance. If a model hallucinates a Lean ID, leaks a hypothesis outside its branch scope, or invents an unsupported tool, the gate visibly rejects it and triggers at most one bounded schema repair.\n' +
    '- Mention our automated unit, HTTP API, and SVG layout sanity tests passing cleanly, plus the live "Test Validator Rejection" button in the UI.'
  );
}

// =========================================================================
// SLIDE 04 — THREE-TIER COMPACT PROOF LADDER
// =========================================================================
{
  const s = addContentSlide(
    'Three-Tier Compact Lean 4 Proof Ladder',
    'Verbatim Mathlib4 proofs (commit c2eaf80), all <= 9 lines to prevent reading fatigue during evaluation',
    4
  );

  const tiers = [
    {
      x: 0.65, badge: 'Tier 1 · Trivial (2 lines)', badgeW: 2.55, color: C.teal, soft: C.tealSoft,
      title: 'De Morgan for Sets', decl: 'Set.compl_union',
      code: 'theorem compl_union (s t : Set α) :\n  (s ∪ t)ᶜ = sᶜ ∩ tᶜ :=\n  compl_sup',
      challenge: 'Opaque 1-word delegation to BooleanAlgebra. Tests ambient universe α, inclusive union, and universal quantification.',
      audience: 'Target: 1st-year undergrad',
    },
    {
      x: 4.78, badge: 'Tier 2 · College-Hard (8 lines)', badgeW: 2.95, color: C.plum, soft: C.plumSoft,
      title: 'Preconnected IVT', decl: 'intermediate_value_univ₂',
      code: 'obtain ⟨x, _, hfg, hgf⟩ :=\n  isPreconnected_closed_iff.1\n  isPreconnected_univ _ _\n  (isClosed_le hf hg) (isClosed_le hg hf)\n  (fun _ _ => le_total _ _) ⟨a,…⟩ ⟨b,…⟩\nexact ⟨x, le_antisymm hfg hgf⟩',
      challenge: 'Proves IVT WITHOUT bisection or suprema! Uses closed-set cover via OrderClosedTopology, le_total, and le_antisymm.',
      audience: 'Target: College math student',
    },
    {
      x: 8.91, badge: 'Tier 3 · Professor-Hard (9 lines)', badgeW: 3.16, color: C.ochre, soft: C.ochreSoft,
      title: 'Tychonoff via Ultrafilters', decl: 'isCompact_pi_infinite',
      code: 'simp only [isCompact_iff_ultrafilter_le_nhds,\n  nhds_pi, le_pi, le_principal_iff]\nintro h f hfs\nhave : ∀ i, ∃ x ∈ s i,\n  Tendsto (eval i) f (𝓝 x) := …\nchoose x hx using this\nexact ⟨x, …⟩',
      challenge: 'Compresses 4 topological equivalences into simp only, relies on ultrafilter pushforward maximality, and invokes Axiom of Choice (choose).',
      audience: 'Target: Math faculty / researcher',
    },
  ];

  tiers.forEach((tr) => {
    box(s, tr.x, 1.52, 3.77, 5.22, C.white, C.border, { rounded: true, radius: 0.03 });
    pill(s, tr.badge, tr.x + 0.18, 1.70, tr.badgeW, 0.36, tr.soft, tr.color, tr.color, 10.8);
    txt(s, tr.title, tr.x + 0.18, 2.16, 3.41, 0.38, 17, { bold: true, color: C.ink });
    txt(s, tr.decl, tr.x + 0.18, 2.52, 3.41, 0.30, 11.8, { fontFace: 'Consolas', color: tr.color });

    box(s, tr.x + 0.18, 2.86, 3.41, 1.80, C.panel, C.border, { rounded: true, radius: 0.03 });
    txt(s, tr.code, tr.x + 0.26, 2.94, 3.25, 1.64, 9.0, { fontFace: 'Consolas', color: C.ink, valign: 'mid', lineSpacingMultiple: 1.12 });

    txt(s, tr.challenge, tr.x + 0.18, 4.78, 3.41, 1.32, 12.2, { color: C.ink });
    txt(s, tr.audience, tr.x + 0.18, 6.22, 3.41, 0.36, 11.8, { bold: true, color: C.muted });
  });

  s.addNotes(
    'SLIDE 04 — 3-TIER COMPACT PROOF LADDER (1:00)\n' +
    '- Explain why length discipline matters: during a 20-30 minute human study, 80-line proofs cause reader fatigue that confounds comprehension scores.\n' +
    '- All three proofs come verbatim from pinned Mathlib4 commit c2eaf80729 and stay at 2, 8, and 9 lines — yet jump steeply in conceptual sophistication.\n' +
    '- Point out the trap in Tier 2: an LLM that ignores the Lean code and writes a generic calculus bisection story fails fidelity, because Mathlib proves IVT via two closed covering sets on a PreconnectedSpace.\n' +
    '- Point out Tier 3: even a math professor outside Bourbaki filter topology must pause to unpack why `f.map (eval i)` stays an ultrafilter and where `choose` injects the Axiom of Choice.'
  );
}

// =========================================================================
// SLIDE 05 — DISQUALIFIED BASELINE: QWEN3.5-0.8B FAILED CASE
// =========================================================================
{
  const s = addContentSlide(
    'Failed Baseline: Why Qwen3.5-0.8B Was Cut',
    'Course brief suggested Qwen3.5-0.8B — exploratory tests showed it could not handle higher proofs fairly',
    5
  );

  box(s, 0.65, 1.50, 12.03, 1.06, C.ochreSoft, C.ochre, { rounded: true, radius: 0.04 });
  txt(s, 'Methodological Decision: Excluded as an Unfair Baseline (Qualitative Rejection — Zero Fabricated Scores)', 0.90, 1.62, 11.53, 0.34, 14, { bold: true, color: C.ochre });
  txt(s, 'Keeping a 0.8B model that collapses on Tier 2–3 Lean 4 terms would measure sub-billion capacity collapse instead of our actual research question: whether capable LLMs find optimal, faithful proof explanations.', 0.90, 1.98, 11.53, 0.50, 12.5, { color: C.ink });

  const fails = [
    {
      y: 2.74, tag: 'Tier 1 · Fragile Partial', fill: C.ochreSoft, stroke: C.ochre,
      text: 'Set.compl_union: Paraphrased De Morgan informally, but struggled to bind formal Lean IDs, ambient universe α, and valid SVG coordinates.',
    },
    {
      y: 4.10, tag: 'Tier 2 · Unfaithful Hallucination', fill: C.dangerSoft, stroke: C.danger,
      text: 'intermediate_value_univ₂: Ignored PreconnectedSpace closed sets (isClosed_le, le_total, le_antisymm) and hallucinated calculus bisection prose.',
    },
    {
      y: 5.46, tag: 'Tier 3 · Structural Collapse', fill: C.dangerSoft, stroke: C.danger,
      text: 'isCompact_pi_infinite: Could not unpack ultrafilter compactness, nhds_pi, Ultrafilter.map, or choose; emitted malformed, unusable outputs.',
    },
  ];
  fails.forEach((f) => {
    box(s, 0.65, f.y, 7.15, 1.22, f.fill, f.stroke, { rounded: true, radius: 0.04 });
    txt(s, f.tag, 0.88, f.y + 0.14, 6.70, 0.34, 13.5, { bold: true, color: f.stroke });
    txt(s, f.text, 0.88, f.y + 0.50, 6.70, 0.64, 12.2, { color: C.ink });
  });

  box(s, 8.12, 2.74, 4.56, 3.94, C.white, C.border, { rounded: true, radius: 0.04 });
  txt(s, 'Pivot to a Fair Comparison', 8.38, 2.94, 4.04, 0.38, 16, { bold: true, color: C.teal });
  txt(s, 'To test our research question fairly across Trivial → Professor proofs, we selected two capable reasoning regimes:', 8.38, 3.38, 4.04, 0.78, 12.2, { color: C.ink });

  box(s, 8.38, 4.28, 4.04, 0.98, C.tealSoft, C.teal, { rounded: true, radius: 0.04 });
  txt(s, 'GPT-6.1 Terra · medium reasoning', 8.54, 4.38, 3.72, 0.34, 13, { bold: true, color: C.teal });
  txt(s, 'Lighter / faster baseline capable of structured Lean grounding.', 8.54, 4.74, 3.72, 0.44, 11.6, { color: C.ink });

  box(s, 8.38, 5.42, 4.04, 1.02, C.plumSoft, C.plum, { rounded: true, radius: 0.04 });
  txt(s, 'GPT-6.2 Astra · xhigh reasoning', 8.54, 5.52, 3.72, 0.34, 13, { bold: true, color: C.plum });
  txt(s, 'Frontier large model on extra-high reasoning for deep proof unpacking.', 8.54, 5.88, 3.72, 0.46, 11.6, { color: C.ink });

  s.addNotes(
    'SLIDE 05 — QWEN3.5-0.8B FAILED BASELINE (1:00)\n' +
    '- Be direct and transparent: page 3 of the course brief encouraged starting with small everyday-hardware models like Qwen3.5-0.8B.\n' +
    '- In exploratory testing, Qwen3.5-0.8B proved useless on higher-tier Lean proofs (Tiers 2 and 3): it lost Lean reference bindings, fell back to memorized calculus stories unrelated to Mathlib’s closed-set proof, and collapsed on Tychonoff ultrafilters.\n' +
    '- We explicitly note that keeping Qwen3.5-0.8B as the sole small-model baseline would be unfair to our research goal — so we document it honestly as a qualitative capacity-floor finding (with no fabricated scores) and compare GPT-6.1 Terra (medium) against GPT-6.2 Astra (xhigh).'
  );
}

// =========================================================================
// SLIDE 06 — QUANTITATIVE BENCHMARK RESULTS (NATIVE CHARTS!)
// =========================================================================
{
  const s = addContentSlide(
    'Benchmark Results: Terra vs. Astra',
    'Deterministic metrics across 6 isolated runs (3 tiers × 2 models · initial v1 → revised v2 + 1-step repair)',
    6
  );

  const stats = [
    { x: 0.65, val: '3 / 3 vs 2 / 3', lbl: 'First-pass gate pass\nAstra 0 err · Terra 6 err (T1)', color: C.plum, fill: C.plumSoft },
    { x: 3.74, val: '100% vs 96%', lbl: 'Avg Lean expr coverage\nTerra missed product set (T3)', color: C.teal, fill: C.tealSoft },
    { x: 6.83, val: '+92% vs +10%', lbl: 'v1 → v2 visual expansion\nAstra 13→25 · Terra 13→15 ops', color: C.sage, fill: C.sageSoft },
    { x: 9.92, val: '1 vs 3', lbl: 'ToolRequests logged\nAstra 1 (T3) · Terra 3 (T1–T3)', color: C.ochre, fill: C.ochreSoft },
  ];
  stats.forEach((st) => {
    box(s, st.x, 1.50, 2.76, 1.28, st.fill, C.border, { rounded: true, radius: 0.04 });
    txt(s, st.val, st.x + 0.14, 1.60, 2.48, 0.50, 23, { bold: true, color: st.color, align: 'center', valign: 'mid' });
    txt(s, st.lbl, st.x + 0.14, 2.14, 2.48, 0.56, 11.2, { color: C.ink, align: 'center', valign: 'top' });
  });

  // Left Native Chart: SVG Operations Growth (v1 -> v2)
  box(s, 0.65, 2.94, 5.88, 3.84, C.white, C.border, { rounded: true, radius: 0.03 });
  s.addChart(
    pptx.ChartType.bar,
    [
      {
        name: 'Terra v1 (med)',
        labels: ['Tier 1 (Sets)', 'Tier 2 (IVT)', 'Tier 3 (Tychonoff)'],
        values: [t1Terra.initialOperationCount, t2Terra.initialOperationCount, t3Terra.initialOperationCount],
      },
      {
        name: 'Terra v2 (med)',
        labels: ['Tier 1 (Sets)', 'Tier 2 (IVT)', 'Tier 3 (Tychonoff)'],
        values: [t1Terra.revisedOperationCount, t2Terra.revisedOperationCount, t3Terra.revisedOperationCount],
      },
      {
        name: 'Astra v1 (xhigh)',
        labels: ['Tier 1 (Sets)', 'Tier 2 (IVT)', 'Tier 3 (Tychonoff)'],
        values: [t1Astra.initialOperationCount, t2Astra.initialOperationCount, t3Astra.initialOperationCount],
      },
      {
        name: 'Astra v2 (xhigh)',
        labels: ['Tier 1 (Sets)', 'Tier 2 (IVT)', 'Tier 3 (Tychonoff)'],
        values: [t1Astra.revisedOperationCount, t2Astra.revisedOperationCount, t3Astra.revisedOperationCount],
      },
    ],
    {
      x: 0.80,
      y: 3.04,
      w: 5.58,
      h: 3.60,
      barDir: 'col',
      barGrouping: 'clustered',
      showTitle: true,
      title: 'Visual Expansion: Initial v1 vs. Revised v2 (SVG Ops)',
      titleFontFace: 'Libron',
      titleFontSize: 12.5,
      titleColor: C.ink,
      chartColors: ['9FBBC9', C.teal, 'B7AECB', C.plum],
      showValue: true,
      dataLabelPosition: 'outEnd',
      dataLabelFormatCode: '0',
      dataLabelFontFace: 'Libron',
      dataLabelFontSize: 9.5,
      dataLabelColor: C.ink,
      showLegend: true,
      legendPos: 'b',
      legendFontFace: 'Libron',
      legendFontSize: 9.5,
      catAxisLabelFontFace: 'Libron',
      catAxisLabelFontSize: 10.5,
      catAxisLabelColor: C.ink,
      valAxisLabelFontFace: 'Libron',
      valAxisLabelFontSize: 9.5,
      valAxisLabelColor: C.muted,
      valAxisMaxVal: 30,
      valGridLine: { color: 'E1E7EB', size: 0.6 },
      catGridLine: { style: 'none' },
    }
  );

  // Right Native Chart: Average Grounding Depth (v2)
  box(s, 6.80, 2.94, 5.88, 3.84, C.white, C.border, { rounded: true, radius: 0.03 });
  s.addChart(
    pptx.ChartType.bar,
    [
      {
        name: 'GPT-6.1 Terra (medium)',
        labels: ['Corresp. Maps', 'Grounded Claims', 'Steps', 'Probes'],
        values: [
          aggTerra.avgCorrespondenceCount,
          aggTerra.avgClaimCount,
          aggTerra.avgStepCount,
          aggTerra.avgProbeCount,
        ],
      },
      {
        name: 'GPT-6.2 Astra (xhigh)',
        labels: ['Corresp. Maps', 'Grounded Claims', 'Steps', 'Probes'],
        values: [
          aggAstra.avgCorrespondenceCount,
          aggAstra.avgClaimCount,
          aggAstra.avgStepCount,
          aggAstra.avgProbeCount,
        ],
      },
    ],
    {
      x: 6.95,
      y: 3.04,
      w: 5.58,
      h: 3.60,
      barDir: 'col',
      barGrouping: 'clustered',
      showTitle: true,
      title: 'Mean Grounding & Interaction Depth (Revised v2)',
      titleFontFace: 'Libron',
      titleFontSize: 12.5,
      titleColor: C.ink,
      chartColors: [C.teal, C.plum],
      showValue: true,
      dataLabelPosition: 'outEnd',
      dataLabelFormatCode: '0.0',
      dataLabelFontFace: 'Libron',
      dataLabelFontSize: 9.5,
      dataLabelColor: C.ink,
      showLegend: true,
      legendPos: 'b',
      legendFontFace: 'Libron',
      legendFontSize: 9.5,
      catAxisLabelFontFace: 'Libron',
      catAxisLabelFontSize: 10.5,
      catAxisLabelColor: C.ink,
      valAxisLabelFontFace: 'Libron',
      valAxisLabelFontSize: 9.5,
      valAxisLabelColor: C.muted,
      valAxisMaxVal: 10,
      valGridLine: { color: 'E1E7EB', size: 0.6 },
      catGridLine: { style: 'none' },
    }
  );

  s.addNotes(
    'SLIDE 06 — QUANTITATIVE BENCHMARK RESULTS (1:15)\n' +
    '- Every single number on this slide is measured live from our 6 isolated runs in runs/summary.json — zero fabricated data.\n' +
    '- Key Finding 1 (Contract & Gate Fidelity): Astra (xhigh) passed our deterministic validator 3/3 on the first try (0 errors, 0 warnings). Terra (medium) passed 2/3 — on Tier 1 it omitted the singular `proofRef` on all 6 probe options, causing our gate to block rendering cleanly. Running our bounded 1-step schema repair fixed all 6 errors -> 3/3 post-repair.\n' +
    '- Key Finding 2 (Propose-Assess-Revise Power): Both models started near 13 SVG ops in v1, but Astra’s extra-high reasoning self-critique drove a +92% expansion (to 25 avg ops) to fix specific pedagogical ambiguities, whereas Terra only expanded +10% (to 14.7 ops).\n' +
    '- Key Finding 3 (Tier 3 Coverage): On Tychonoff (Tier 3), Terra achieved 87.5% expression coverage (missing `expr_product_set`), while Astra achieved 100% coverage across all three tiers.'
  );
}

// =========================================================================
// SLIDE 07 — QUALITATIVE DEEP-DIVE ACROSS ALL 3 TIERS
// =========================================================================
{
  const s = addContentSlide(
    'Qualitative Results: Open Worlds & Reasoning',
    '6 distinct worlds chosen across 6 runs — extra-high reasoning shines in misconception repair & Tier 3 rigor',
    7
  );

  box(s, 0.65, 1.50, 1.95, 0.44, C.panel, C.border);
  txt(s, 'Proof Tier', 0.78, 1.56, 1.70, 0.34, 13, { bold: true, color: C.ink, valign: 'mid' });
  box(s, 2.68, 1.50, 4.92, 0.44, C.tealSoft, C.teal);
  txt(s, 'GPT-6.1 Terra (medium reasoning)', 2.82, 1.56, 4.65, 0.34, 13.2, { bold: true, color: C.teal, valign: 'mid' });
  box(s, 7.68, 1.50, 5.00, 0.44, C.plumSoft, C.plum);
  txt(s, 'GPT-6.2 Astra (xhigh reasoning)', 7.82, 1.56, 4.72, 0.34, 13.2, { bold: true, color: C.plum, valign: 'mid' });

  const rows = [
    {
      y: 2.04, h: 1.48,
      tier: 'Tier 1 · Trivial\nSet.compl_union\n(2 lines)',
      tWorld: 'Membership inspection desk',
      tBody: '11 ops · 3 claims · 1 ToolReq (set-region shading). Rejected first pass (6 missing probe proofRefs) → rescued by 1-step schema repair.',
      aWorld: 'Two subject indexes in a library catalogue',
      aBody: '24 ops · 6 claims · 0 errors. v2 critique noticed 1 "neither" example cannot distinguish AND vs OR — expanded to all 4 rows + separate compl_sup step.',
    },
    {
      y: 3.62, h: 1.48,
      tier: 'Tier 2 · College\nIVT (Preconnected)\n(8 lines)',
      tWorld: 'Preconnected park with 2 closed territories',
      tBody: '16 ops · 7 claims · 1 ToolReq (counterexample explorer). Stays close to park metaphor; v2 adds explicit a ∈ U and b ∈ V witness labels.',
      aWorld: 'Double-entry field register',
      aBody: '25 ops · 9 claims · 0 errors. Breaks free of park cliché; v2 adds hypothetical disjoint-cover page showing totality/closedness + parallel hfg & hgf before le_antisymm.',
    },
    {
      y: 5.20, h: 1.56,
      tier: 'Tier 3 · Professor\nTychonoff Theorem\n(9 lines)',
      tWorld: 'Coordinate projection & assembly workbench',
      tBody: '17 ops · 7 claims · 87.5% expr cov. (missed expr_product_set) · 1 ToolReq (quantifier explorer). Higher-level flow of eval_i pushforward & choose.',
      aWorld: 'Two-sided query ledger',
      aBody: '26 ops · 8 claims · 100% cov. · 3 probes · 1 ToolReq (symbolic preimage query). Explicitly maps preimage containment + complement preservation for ultrafilter maximality & ∀∃→∃∀ choice arrow.',
    },
  ];

  rows.forEach((r) => {
    box(s, 0.65, r.y, 1.95, r.h, C.panel, C.border);
    txt(s, r.tier, 0.78, r.y + 0.12, 1.70, r.h - 0.24, 12.2, { bold: true, color: C.ink, valign: 'mid' });

    box(s, 2.68, r.y, 4.92, r.h, C.white, C.border);
    txt(s, r.tWorld, 2.84, r.y + 0.12, 4.60, 0.34, 13.2, { bold: true, color: C.teal });
    txt(s, r.tBody, 2.84, r.y + 0.46, 4.60, r.h - 0.56, 11.8, { color: C.ink });

    box(s, 7.68, r.y, 5.00, r.h, C.white, C.border);
    txt(s, r.aWorld, 7.84, r.y + 0.12, 4.68, 0.34, 13.2, { bold: true, color: C.plum });
    txt(s, r.aBody, 7.84, r.y + 0.46, 4.68, r.h - 0.56, 11.8, { color: C.ink });
  });

  s.addNotes(
    'SLIDE 07 — QUALITATIVE DEEP-DIVE (1:15)\n' +
    '- Notice first: all 6 runs produced 6 DIFFERENT explanatory worlds! Our open-world contract prevented generic template lock-in.\n' +
    '- Highlight the sharpest reasoning gap on Tier 3 (Tychonoff): Astra recognized that BOTH `mem_of_superset` (containment of s_i) AND why `f.map (eval_i)` remains an ultrafilter (complement preservation on preimages) use the exact same preimage query test — and added a 3rd probe plus a `Symbolic preimage query` ToolRequest for what v1 SVG cannot interactively evaluate.\n' +
    '- On Tier 2, Terra fell back on the familiar park metaphor, while Astra invented a Double-Entry Field Register tailored specifically to Mathlib’s closed-set le_total / le_antisymm proof.'
  );
}

// =========================================================================
// SLIDE 08 — FROM LEAN CODE TO FORMAL ACADEMIC 2-PAGE PAPERS (PDF)
// =========================================================================
{
  const s = addContentSlide(
    'From Lean 4 Code to Formal 2-Page Papers',
    'Every model run compiles into a LaTeX-style academic mathematical proof paper (strictly <= 2 pages PDF)',
    8
  );

  // Left explanation column
  box(s, 0.65, 1.52, 4.95, 5.20, C.white, C.border, { rounded: true, radius: 0.03 });
  txt(s, 'Goal: Code → Formal Math Paper', 0.88, 1.70, 4.50, 0.36, 15, { bold: true, color: C.teal });
  bulletItems(s, [
    'Authentic academic style: Pure black-and-white Computer Modern (KaTeX) typesetting — zero colored boxes or informal diagrams.',
    'Full mathematical prose: Abstract, preliminaries, italicized Theorem 1 & Lemma 1, continuous formal Proof with displayed equations and Q.E.D. tombstone, counterexample Remarks, booktabs Lean alignment, and numbered References.',
    'Strict <= 2-page cap: All 6 compiled PDFs (Terra & Astra across Tiers 1–3) fit cleanly at 2 pages (verified via PyMuPDF).',
    'Live Studio integration: Default Formal Paper view + one-click PDF download via /api/paper/.',
  ], 0.88, 2.12, 4.50, 3.60, 11.2, C.ink, 4);

  box(s, 0.88, 5.80, 4.48, 0.74, C.sageSoft, C.sage, { rounded: true, radius: 0.04 });
  txt(s, '6 / 6 Formal PDFs Verified <= 2 Pages\npapers/<proofId>/<model>.pdf · Computer Modern LaTeX', 1.02, 5.88, 4.20, 0.58, 10.6, { color: C.sage, bold: true });

  // Right visual preview: Actual Page 1 & Page 2 of Astra's Tier 3 Formal Tychonoff 2-Page Paper!
  box(s, 5.84, 1.52, 6.84, 5.20, C.panel, C.border, { rounded: true, radius: 0.03 });
  txt(s, 'Actual Output: Tychonoff (9 Lean lines → 2-Page Formal PDF, Astra)', 6.06, 1.62, 6.40, 0.38, 11.8, { bold: true, color: C.plum });

  // A4 portrait aspect ratio: 3.04" x 4.30" each (exact 1:1.414)
  box(s, 6.10, 2.04, 3.06, 4.32, C.white, C.line, { lineWidth: 1.0 });
  s.addImage({
    path: path.join(__dirname, 'assets', 'paper-tychonoff-p1.png'),
    x: 6.12, y: 2.06, w: 3.02, h: 4.28,
  });

  box(s, 9.38, 2.04, 3.06, 4.32, C.white, C.line, { lineWidth: 1.0 });
  s.addImage({
    path: path.join(__dirname, 'assets', 'paper-tychonoff-p2.png'),
    x: 9.40, y: 2.06, w: 3.02, h: 4.28,
  });

  txt(s, 'Page 1: Abstract, Theorem, Lemma & Proof', 6.10, 6.42, 3.06, 0.28, 9.4, { color: C.muted, align: 'center' });
  txt(s, 'Page 2: Remarks, Lean Alignment & Refs', 9.38, 6.42, 3.06, 0.28, 9.4, { color: C.muted, align: 'center' });

  s.addNotes(
    'SLIDE 08 — FROM LEAN CODE TO FORMAL 2-PAGE PAPERS (1:00)\n' +
    '- Emphasize the core academic goal: turning dense Lean 4 code into a real, formal, black-and-white mathematical paper that a student or professor can read naturally.\n' +
    '- Point directly to the two actual rendered A4 pages on the right: 9 lines of Mathlib4 Tychonoff Lean code become a crisp 2-page Computer Modern exposition with Abstract, Preliminaries, Theorem 1, Lemma 1, continuous prose Proof with displayed equations and tombstone, counterexample Remarks (maximality/Choice and the box topology), a booktabs Lean 4 alignment table, and numbered References.\n' +
    '- All 6 PDFs (GPT-6.1 Terra medium and GPT-6.2 Astra xhigh across Tiers 1–3) are strictly verified <= 2 pages via PyMuPDF and downloadable straight from Proof Explanation Studio.'
  );
}

// =========================================================================
// SLIDE 09 — HUMAN STUDY PROTOCOL & EVALUATION READINESS
// =========================================================================
{
  const s = addContentSlide(
    'Human Study: Understanding vs. Preference',
    'Implemented in the studio’s Human Study tab — blinded, low-fatigue protocol ready for participants',
    9
  );

  box(s, 0.65, 1.52, 5.85, 5.20, C.white, C.border, { rounded: true, radius: 0.03 });
  txt(s, 'Blinded Within-Subject Protocol', 0.90, 1.72, 5.35, 0.38, 16, { bold: true, color: C.teal });

  const steps = [
    { y: 2.24, n: '1', t: 'Informed Consent & Pseudonymous ID', d: 'Explicit opt-in required (enforced by API HTTP 400). Logs prior math & Lean background without PII.' },
    { y: 3.36, n: '2', t: '3 Compact Proofs · Arms A / B / C', d: 'Each reader sees all 3 tiers (<= 9 lines to prevent fatigue), assigned blindly across Reviewed Text, Terra, and Astra.' },
    { y: 4.54, n: '3', t: 'Timed Examination & Blinded Export', d: 'Tracks elapsed time per proof and exports anonymized JSON logs to runs/study_responses/ for blind 2-rater scoring.' },
  ];
  steps.forEach((st) => {
    box(s, 0.90, st.y, 0.44, 0.44, C.tealSoft, C.teal, { rounded: true, radius: 0.5 });
    txt(s, st.n, 0.90, st.y + 0.02, 0.44, 0.40, 14, { bold: true, color: C.teal, align: 'center', valign: 'mid' });
    txt(s, st.t, 1.48, st.y, 4.78, 0.34, 13.5, { bold: true, color: C.ink });
    txt(s, st.d, 1.48, st.y + 0.36, 4.78, 0.72, 12, { color: C.muted });
  });

  txt(s, 'Status: Protocol & software complete; human recruitment pending (no learner scores claimed yet).', 0.90, 5.96, 5.35, 0.56, 12, { italic: true, color: C.ochre });

  box(s, 6.78, 1.52, 5.90, 3.12, C.sageSoft, C.sage, { rounded: true, radius: 0.03 });
  txt(s, 'Objective Rubric (0–6 per proof)', 7.02, 1.70, 5.42, 0.38, 15.5, { bold: true, color: C.sage });
  bulletItems(s, [
    'Assumptions (0–2): Identify critical hypotheses & scopes (ambient α, OrderClosedTopology, ultrafilter maximality).',
    'Key Inference (0–2): Reconstruct why the formal step works (le_total + preconnectedness, or choose stitching limits).',
    'Transfer (0–2): Predict exact breakage on a modified case (replacing product topology with box topology breaks nhds_pi / le_pi).',
  ], 7.02, 2.16, 5.42, 2.34, 12.2, C.ink, 5);

  box(s, 6.78, 4.84, 5.90, 1.88, C.plumSoft, C.plum, { rounded: true, radius: 0.03 });
  txt(s, 'Separated Subjective Ratings', 7.02, 5.00, 5.42, 0.36, 15, { bold: true, color: C.plum });
  txt(s, 'Self-reported confidence (1–5) and visual clarity/preference (1–5) are logged separately so we can test whether fluent AI visuals create an "illusion of understanding" vs genuine transfer gains.', 7.02, 5.42, 5.42, 1.16, 12.4, { color: C.ink });

  s.addNotes(
    'SLIDE 08 — HUMAN STUDY PROTOCOL (0:55)\n' +
    '- Emphasize our strict scientific discipline: we do NOT claim human learning gains before collecting consenting participant data.\n' +
    '- Show why the study is truly ready to run today: the Human Study tab enforces informed consent at the API layer, counterbalances conditions blindly across Arms A/B/C, keeps every proof under 10 lines to prevent fatigue, and separates 0–6 blind-scored mathematical understanding from 1–5 perceived clarity/confidence.\n' +
    '- Mention the Tier 3 transfer question (box topology breaking nhds_pi/le_pi) as a concrete test of real mathematical transfer.'
  );
}

// =========================================================================
// SLIDE 10 — LIMITATIONS, REFLECTION & ROADMAP TO DEC 23
// =========================================================================
{
  const s = addContentSlide(
    'Limitations & Roadmap to Dec 23',
    'Clear scope boundaries, lessons learned from building the prototype, and execution schedule',
    10
  );

  box(s, 0.65, 1.52, 5.95, 5.20, C.white, C.border, { rounded: true, radius: 0.03 });
  txt(s, 'Limitations & Critical Reflection', 0.90, 1.70, 5.45, 0.38, 16, { bold: true, color: C.ochre });
  bulletItems(s, [
    'Cached Mathlib4 records: Lean 4 was not installed locally; ProofRecords pin commit c2eaf80 with disclosed manual annotations instead of live InfoTrees.',
    'Structural gate ≠ prose proof: Deterministic validation catches bad IDs, scope leaks, and unsupported tools, while expert review certifies analogy prose.',
    'Bounded local search: Propose → assess → revise improves drafts on fixed criteria, but cannot certify a global optimum over all explanations.',
    'Small-model capacity floor: Qwen3.5-0.8B confirmed that formal proof grounding needs stronger reasoning than laptop-local 0.8B models provide.',
    'Human pilot next: Technical benchmark is complete (6 real runs); consenting learner evaluation runs next week ahead of Dec 23.',
  ], 0.90, 2.18, 5.45, 4.38, 12.1, C.ink, 5);

  box(s, 6.86, 1.52, 5.82, 2.94, C.tealSoft, C.teal, { rounded: true, radius: 0.03 });
  txt(s, 'Delivery Schedule to Final Report', 7.10, 1.66, 5.34, 0.34, 15.5, { bold: true, color: C.teal });
  const milestones = [
    ['Dec 7', 'Submit Demo & Results slides (30%) + prototype repo'],
    ['Dec 9 / 11', 'Live studio walkthrough & Q&A demo'],
    ['Dec 12–18', 'Run consenting pilot (6–12 readers) & blind 0–6 scoring'],
    ['Dec 19–22', 'Draft final academic paper, reproducibility & AI audit'],
    ['Dec 23 23:59', 'Submit Final Report (50%) & clean Git commit history'],
  ];
  milestones.forEach(([dt, desc], idx) => {
    const yy = 2.08 + idx * 0.44;
    txt(s, dt, 7.10, yy, 1.32, 0.36, 12.2, { bold: true, color: C.teal });
    txt(s, desc, 8.46, yy, 4.04, 0.40, 11.6, { color: C.ink });
  });

  box(s, 6.86, 4.62, 5.82, 2.10, C.panel, C.border, { rounded: true, radius: 0.03 });
  txt(s, 'Future Extensions (Post-Course)', 7.10, 4.76, 5.34, 0.34, 15, { bold: true, color: C.ink });
  bulletItems(s, [
    'Live Lean 4 InfoTree / ProofWidgets4 exporter for arbitrary proofs.',
    'Implement logged ToolRequests (symbolic preimage query, counterexamples).',
    'Tangible physical proof pieces reusing the same formal object IDs.',
  ], 7.10, 5.14, 5.34, 1.50, 11.4, C.ink, 3);

  s.addNotes(
    'SLIDE 09 — LIMITATIONS & ROADMAP (0:55)\n' +
    '- Reflect candidly as required by page 8 of the course brief: what worked (deterministic SVG contracts, open-world generation, validator catching real Tier 1 errors, 1-step repair), what did not (Qwen3.5-0.8B on higher tiers, live Lean local installation overhead).\n' +
    '- Outline the concrete two-week execution window between the Dec 9/11 demo and the Dec 23 23:59 final report deadline.'
  );
}

// =========================================================================
// SLIDE 11 — SOURCES & GENERATIVE AI DISCLOSURE
// =========================================================================
{
  const s = addContentSlide(
    'Sources & Transparent Generative AI Disclosure',
    'Academic foundations, pinned formal sources, and mandatory course AI-use declaration',
    11
  );

  box(s, 0.65, 1.52, 6.05, 5.20, C.white, C.border, { rounded: true, radius: 0.03 });
  txt(s, 'Key Literature & Formal Sources', 0.90, 1.72, 5.55, 0.38, 16, { bold: true, color: C.teal });

  const refItems = [
    ['Shneiderman (2007) — Creativity Support Tools (CACM)', REFS.shneiderman],
    ['Nakakoji (2006) — Running Shoes, Dumbbells & Skis', REFS.nakakoji],
    ['Gentner (1983) — Structure-Mapping Theory of Analogy', REFS.gentner],
    ['Ainsworth (2006) — DeFT Multiple Representations Framework', REFS.ainsworth],
    ['Pryzant et al. (2023) — ProTeGi Textual Gradients (EMNLP)', REFS.protegi],
    ['Yuksekgonul et al. (2025) — TextGrad Optimization (Nature)', REFS.textgrad],
    ['Paperproof — Visual Lean 4 Proof Trees', REFS.paperproof],
    ['ProofWidgets4 — Extensible Lean 4 UI Widgets', REFS.proofwidgets],
    ['LeanTutor (2025) — Formal Proof Tutoring Baseline', REFS.leantutor],
    ['Mathlib4 Pinned Corpus (commit c2eaf80, Apache-2.0)', REFS.mathlib],
  ];
  refItems.forEach(([label, url], idx) => {
    txt(s, label, 0.90, 2.20 + idx * 0.43, 5.55, 0.36, 12.2, {
      color: C.teal,
      hyperlink: { url },
    });
  });

  box(s, 6.95, 1.52, 5.73, 5.20, C.plumSoft, C.plum, { rounded: true, radius: 0.03 });
  txt(s, 'Generative AI Use Declaration', 7.20, 1.72, 5.25, 0.38, 16, { bold: true, color: C.plum });
  bulletItems(s, [
    'Experimental Subject Models: GPT-6.2 Astra (xhigh reasoning) and GPT-6.1 Terra (medium reasoning) generated all 6 isolated proof-explanation runs and the 1-step schema repair stored verbatim in runs/.',
    'Disqualified Baseline: Qwen3.5-0.8B (course brief p. 3) was explored qualitatively and documented as a failed baseline without fabricated scores.',
    'Engineering & Drafting Assistance: Gemini 4 Neon assisted with implementing the Python/SVG studio prototype, validator, automated tests, and slide generation code; Codex assisted earlier with Oct 2026 literature synthesis and proposal planning.',
    'Verification & Honesty: All Mathlib4 declarations are verbatim from commit c2eaf80; all quantitative charts come deterministically from runs/summary.json; no human-study scores are claimed prior to consenting sessions.',
  ], 7.20, 2.20, 5.25, 4.38, 12.2, C.ink, 5);

  s.addNotes(
    'SLIDE 10 — SOURCES & AI DISCLOSURE\n' +
    '- Satisfies the course brief’s explicit ethical requirement (pp. 6–8) to declare Generative AI use critically across both the experimental system and development workflow.\n' +
    '- All links on this slide are live hyperlinks in the exported PowerPoint and PDF.\n' +
    '- Thank the audience and invite questions — ready to switch immediately to the live local Proof Explanation Studio prototype at http://127.0.0.1:8000!'
  );
}

const outPath = path.join(__dirname, 'proof-explanation-studio-demo-results.pptx');
pptx.writeFile({ fileName: outPath }).then(() => {
  console.log('Wrote presentation:', outPath);
});
