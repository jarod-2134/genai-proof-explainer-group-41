const pptxgen = require('pptxgenjs');
const path = require('node:path');

const pptx = new pptxgen();
pptx.layout = 'LAYOUT_WIDE';
pptx.title = 'Proof Explanation Studio: from proof to insight';
pptx.author = 'GenAI project team';
pptx.subject = 'Creative explanations, architecture and development roadmap';
pptx.lang = 'en-GB';
pptx.theme = { headFontFace: 'Libron', bodyFontFace: 'Libron', lang: 'en-GB' };

const C = {
  bg: '0D1B2A', panel: '172B40', raised: '20394F', line: '36556C',
  white: 'F3F7FA', muted: 'A9BDCC', lean: '68D0C6', model: 'B9A2ED',
  ours: 'F2BA78', purple: '41375B', teal: '164B50', amber: '54402D',
};
const S = pptx.ShapeType;
const refs = {
  openai: 'https://openai.com/index/sharing-ai-progress-in-mathematics/',
  lean: 'https://lean-lang.org/doc/reference/latest/Elaboration-and-Compilation/',
  check: 'https://lean-lang.org/doc/reference/latest/ValidatingProofs/',
  paper: 'https://github.com/Paper-Proof/paperproof',
  tutor: 'https://arxiv.org/abs/2506.08321',
  widgets: 'https://github.com/leanprover-community/ProofWidgets4',
  mathlib: 'https://github.com/leanprover-community/mathlib4',
  creativity: 'https://doi.org/10.1145/1323688.1323689',
};
const morphSlides = [5, 6, 8, 11];

function t(slide, value, x, y, w, h, size = 24, extra = {}) {
  slide.addText(value, { x, y, w, h, fontFace: 'Libron', fontSize: size,
    color: C.white, margin: 0, valign: 'mid', lineSpacingMultiple: 1.06,
    paraSpaceAfter: 0, ...extra });
}
function rect(slide, x, y, w, h, fill = C.panel, name, border = fill) {
  slide.addShape(S.rect, { x, y, w, h, objectName: name,
    fill: { color: fill }, line: { color: border, width: 0.8 } });
}
function ln(slide, x1, y1, x2, y2, colour = C.line, name, arrow = false, width = 1.3) {
  slide.addShape(S.line, { x: Math.min(x1, x2), y: Math.min(y1, y2),
    w: Math.abs(x2 - x1), h: Math.abs(y2 - y1), flipH: x2 < x1, flipV: y2 < y1,
    objectName: name, line: { color: colour, width, endArrowType: arrow ? 'triangle' : 'none' } });
}
function dot(slide, x, y, d, fill, name, border = fill) {
  slide.addShape(S.ellipse, { x, y, w: d, h: d, objectName: name,
    fill: { color: fill }, line: { color: border, width: 1.3 } });
}
function base(section, title, n) {
  const slide = pptx.addSlide(); slide.background = { color: C.bg };
  t(slide, section, 0.68, 0.32, 11.9, 0.35, 15, { color: C.muted });
  t(slide, title, 0.68, 0.88, 11.95, 0.95, 33, { bold: true });
  ln(slide, 0.75, 7.12, 1.52, 7.12);
  [C.lean, C.model, C.ours].forEach((c, i) => dot(slide, 0.73 + i * 0.34, 7.055, 0.13, c));
  t(slide, 'Proof Explanation Studio', 1.83, 6.97, 7.9, 0.29, 11, { color: C.muted });
  t(slide, String(n).padStart(2, '0'), 12.05, 6.95, 0.55, 0.3, 12, { color: C.muted, align: 'right' });
  return slide;
}
function note(slide, content, keys = []) {
  slide.addNotes(content + '\n\nSources\n' + keys.map(k => refs[k]).join('\n'));
}
function tile(slide, label, x, y, fill, name, w = 1.25) {
  t(slide, label, x, y, w, w, 36, { bold: true, color: C.bg,
    fill: { color: fill }, line: { color: fill }, align: 'center', objectName: name });
}
function network(slide, x, y, w, h, small = false, animate = false) {
  const d = small ? 0.22 : 0.33;
  const points = Array.from({ length: 4 }, (_, col) =>
    Array.from({ length: 4 }, (_, row) => ({ x: x + col * w / 3, y: y + row * h / 3 })));
  points.slice(0, 3).forEach((layer, c) => layer.forEach((a, r) => {
    points[c + 1].forEach((b, q) => {
      const highlight = r === q;
      ln(slide, a.x + d / 2, a.y + d / 2, b.x + d / 2, b.y + d / 2,
        highlight ? '6B668E' : C.line,
        animate && highlight ? `wipe_${c + 1}_path_${r}` : `!!net_edge_${c}_${r}_${q}`,
        false, highlight ? 1.7 : 0.55);
    });
  }));
  points.forEach((layer, c) => layer.forEach((p, r) =>
    dot(slide, p.x, p.y, d, c === 0 ? C.lean : c === 3 ? C.ours : C.model,
      `!!net_node_${c}_${r}`, C.bg)));
}
function logic(stage) {
  const title = ['Start from what the proof gives us', 'Extract the two facts', 'Reassemble them for the goal'][stage];
  const s = base('Example 1 · logical building blocks', title, 4 + stage);
  t(s, 'P ∧ Q → Q ∧ P', 0.8, 1.98, 11.6, 0.65, 31, { fontFace: 'Cambria Math', color: C.lean });
  rect(s, 0.88, 3.0, 3.58, 2.0, C.panel, '!!logic_source', C.line);
  rect(s, 8.52, 3.0, 3.58, 2.0, C.panel, '!!logic_goal', C.line);
  t(s, 'Given', 1.0, 5.24, 3.3, 0.45, 22, { color: C.muted, align: 'center', objectName: '!!given_label' });
  t(s, 'Goal', 8.64, 5.24, 3.3, 0.45, 22, { color: C.muted, align: 'center', objectName: '!!goal_label' });
  const coords = stage === 0 ? [[1.2, 3.36], [2.85, 3.36]] :
    stage === 1 ? [[5.02, 3.36], [6.68, 3.36]] : [[10.48, 3.36], [8.83, 3.36]];
  tile(s, 'P', ...coords[0], C.lean, '!!logic_P');
  tile(s, 'Q', ...coords[1], C.model, '!!logic_Q');
  if (stage === 0) t(s, 'Both facts are available.', 0.95, 6.05, 11.4, 0.62, 26);
  if (stage === 1) t(s, 'h.left gives P.  h.right gives Q.', 0.95, 6.05, 11.4, 0.62, 26);
  if (stage === 2) t(s, 'And.intro h.right h.left', 0.95, 6.05, 11.4, 0.62, 24, { fontFace: 'Consolas' });
  note(s, 'This is an illustrative conjunction proof, not a locally checked Lean export. From a hypothesis h : P and Q, projection supplies each fact and And.intro constructs Q and P. The sequence uses Morph to move the same P and Q objects between proof states. Move from slide 4 to 5 to extract; move from 5 to 6 to construct the result. This is a candidate explanation design. It does not imply arbitrary mathematical operations can be reordered. The user can ask to inspect a block and see the source justification. The proposed application must preserve the formal theorem and assumptions.', ['lean', 'check']);
}
function rectangle(split) {
  const n = split ? 8 : 7;
  const s = base('Example 2 · rewriting as a change of representation',
    split ? 'The grouping changes; the quantity stays' : 'The same objects can tell a clearer story', n);
  t(s, 'a × (b + c) = a × b + a × c', 0.82, 2.02, 11.6, 0.75, 31, { fontFace: 'Cambria Math', color: C.lean });
  const size = 0.58, gap = 0.045;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) {
    const x = split ? (c < 4 ? 2.13 + c * (size + gap) : 5.62 + (c - 4) * (size + gap)) : 3.65 + c * (size + gap);
    rect(s, x, 3.23 + r * (size + gap), size, size,
      split && c >= 4 ? C.model : C.lean, `!!rect_${r}_${c}`);
  }
  if (!split) t(s, '3 × 7', 3.65, 5.48, 4.35, 0.65, 30, { fontFace: 'Cambria Math', align: 'center' });
  else {
    t(s, '12', 2.13, 5.48, 2.46, 0.65, 30, { align: 'center' });
    t(s, '+', 4.92, 3.85, 0.5, 0.6, 30, { align: 'center' });
    t(s, '9', 5.62, 5.48, 1.84, 0.65, 30, { align: 'center' });
    t(s, 'One rewrite, made visible.', 8.43, 3.48, 3.8, 1.2, 28, { bold: true });
  }
  note(s, 'A candidate explanation of distributivity over natural numbers. The illustration uses three rows and seven columns. Morph between slides 7 and 8 preserves the identities of all twenty-one tiles while moving them into groups of twelve and nine. A finite numeric picture illustrates an instance rather than proving the universal theorem. The source Lean proof may use a different strategy; in that case this is an additional intuition, not a transcript of the source derivation. The initial implementation must make that provenance distinction explicit and account for boundary cases such as zero.');
}

{
  const s = base('Research proposal', 'From proof to insight', 1);
  t(s, 'Proof Explanation\nStudio', 0.8, 2.03, 6.25, 1.7, 43, { bold: true });
  t(s, 'GenAI turns Lean proofs into\nexplanations people can work with.', 0.84, 4.16, 6.1, 1.02, 25);
  network(s, 7.7, 2.14, 3.6, 2.85, false, true);
  t(s, 'Formal meaning. Creative explanation.', 0.85, 6.05, 11.6, 0.65, 25, { color: C.ours });
  note(s, 'The project asks how a checked proof can become useful human understanding. We reuse existing Lean proofs and a pretrained generative model, then build the context, mathematical block vocabulary and interaction around them. The neural drawing is conceptual, not a claim about the actual internal layers of a transformer. Its staged signals introduce the circuit visual theme. The application remains a proposal; diagrams and examples in this deck are design illustrations, and no user-study results are claimed. Prepared with Codex assistance.', ['openai', 'creativity']);
}
{
  const s = base('The problem', 'Verification leaves an explanation gap', 2);
  rect(s, 0.82, 2.25, 5.8, 3.35);
  t(s, 'example (P Q : Prop) :\n  And P Q -> And Q P := by\n  intro h\n  exact And.intro h.right h.left',
    1.08, 2.74, 5.28, 2.0, 19, { fontFace: 'Consolas', lineSpacingMultiple: 1.22 });
  t(s, 'Why did that\nstep work?', 7.35, 2.58, 5.0, 1.45, 38, { color: C.ours, bold: true });
  t(s, 'Can I reuse\nthe idea?', 7.35, 4.44, 5.0, 1.18, 30);
  t(s, 'AI-produced proofs make this a practical explanation problem.', 0.88, 6.0, 11.6, 0.68, 24);
  note(s, 'OpenAI\'s October mathematics release includes Lean formalizations and discusses improving mathematical exposition and human understanding. The repository also contains artifacts at different verification stages, so selected proofs still need local checking. The small code fragment here is illustrative and has not been executed locally. A formal validity result does not certify the explanatory prose or the visual analogy. We want readers to understand assumptions, key moves and reusable ideas.', ['openai', 'lean', 'check']);
}
{
  const s = base('The idea', 'An explanation you can question and reshape', 3);
  rect(s, 0.85, 2.32, 5.2, 2.05, C.teal);
  t(s, 'The proof fixes\nthe mathematics.', 1.15, 2.68, 4.6, 1.15, 29, { bold: true, color: C.lean });
  rect(s, 6.55, 2.32, 5.9, 2.05, C.purple);
  t(s, 'GenAI chooses\nthe representation.', 6.86, 2.68, 5.25, 1.15, 29, { bold: true, color: C.model });
  ['Show objects', 'Explain this step', 'Try another view'].forEach((v, i) => {
    rect(s, 0.88 + i * 4.02, 5.3, 3.6, 0.9, C.panel, undefined, C.ours);
    t(s, v, 1.02 + i * 4.02, 5.49, 3.32, 0.5, 21, { align: 'center', color: C.ours });
  });
  note(s, 'The primary user is a student or tutor working through an existing proof and preparing an explanation for someone else. Their creative activity is choosing and revising a pedagogical representation. The model can group steps, choose among supported objects and animations, vary detail and respond to questions. Formal types, assumptions, scopes and source references constrain the mathematical content. This is a design aim, not a guarantee that a generated analogy is faithful. Human control and expert review are part of the proposed workflow.', ['creativity']);
}
logic(0); logic(1); logic(2); rectangle(false); rectangle(true);
{
  const s = base('Example 3 · induction', 'An induction step can look like growth', 9);
  t(s, '1 + 3 + 5 = 3²', 0.84, 1.98, 11.65, 0.73, 32, { fontFace: 'Cambria Math', color: C.lean });
  const sets = [[1, 1.6, 4.12, 'base_'], [2, 5.05, 3.5, 'wipe_1_'], [3, 8.9, 2.88, 'wipe_2_']];
  sets.forEach(([n, x, y, prefix]) => {
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++)
      rect(s, x + c * 0.62, y + r * 0.62, 0.58, 0.58,
        n > 1 && (r === n - 1 || c === n - 1) ? C.model : C.lean, `${prefix}tile_${r}_${c}`);
    t(s, `${n}²`, x - 0.14, 5.0, n * 0.62 + 0.22, 0.65, 28,
      { fontFace: 'Cambria Math', align: 'center', objectName: prefix + 'label' });
  });
  ln(s, 2.68, 4.38, 4.42, 4.38, C.line, 'wipe_1_arrow', true);
  ln(s, 6.8, 4.38, 8.28, 4.38, C.line, 'wipe_2_arrow', true);
  t(s, '+3', 3.14, 3.57, 1.0, 0.6, 25, { color: C.model, objectName: 'wipe_1_add' });
  t(s, '+5', 7.1, 3.57, 1.0, 0.6, 25, { color: C.model, objectName: 'wipe_2_add' });
  t(s, 'The next odd number completes the next square.', 0.91, 6.15, 11.6, 0.6, 25);
  note(s, 'Click to build the second square, then click to build the third. New cells are purple. In the next diagram those earlier cells become part of the old teal square. The reusable induction idea is that an n-by-n square gains an L-shaped edge of 2n+1 tiles, producing an (n+1)-by-(n+1) square. The illustrated cases alone are not a universal proof. This is a candidate scene design; the actual source proof and base/successor events must be selected and checked during implementation.');
}
{
  const s = base('Architecture · existing neural model', 'Reuse the model. Give it mathematical context.', 10);
  network(s, 3.6, 2.55, 5.63, 2.6, false, true);
  t(s, 'Proof context', 0.78, 3.22, 2.55, 1.1, 27, { color: C.lean, bold: true });
  t(s, 'Candidate\nscene plan', 10.05, 3.22, 2.5, 1.1, 26, { color: C.ours, bold: true });
  t(s, 'An existing pretrained model', 3.17, 5.6, 6.7, 0.7, 28, { color: C.model, align: 'center' });
  t(s, 'Conceptual network view; the internal layers are illustrative.', 1.0, 6.45, 11.3, 0.3, 14, { color: C.muted, align: 'center' });
  note(s, 'This is the requested neural-network representation. The lines and nodes are a conceptual view of information moving through an existing pretrained generative model; they are not the literal architecture of a particular transformer. We are not proposing training a new neural network or adding neurons. Proof context enters and a structured candidate scene plan leaves. Click through the highlighted paths to show information flow. The next slide keeps the same matched neural nodes and shrinks the model to show where our components fit.');
}
{
  const s = base('Architecture · where we slot in', 'We build the context, constraints and interaction', 11);
  rect(s, 0.78, 2.4, 3.3, 2.9, C.amber, undefined, C.ours);
  t(s, 'Proof adapter', 1.03, 2.65, 2.82, 0.65, 27, { bold: true, color: C.ours });
  t(s, 'Goals and scope\nSource-linked steps\nBlock catalogue', 1.03, 3.43, 2.82, 1.65, 20);
  network(s, 5.0, 3.02, 2.5, 1.85, true, false);
  t(s, 'Pretrained model', 4.43, 5.37, 3.85, 0.6, 23, { color: C.model, align: 'center' });
  ln(s, 4.18, 3.83, 4.78, 3.83, C.ours, undefined, true);
  ln(s, 7.9, 3.83, 8.5, 3.83, C.ours, undefined, true);
  rect(s, 8.77, 2.4, 3.77, 2.9, C.amber, undefined, C.ours);
  t(s, 'Validator + view', 9.03, 2.65, 3.25, 0.65, 27, { bold: true, color: C.ours });
  t(s, 'Check the scene\nRender objects + moves\nLog user choices', 9.03, 3.43, 3.25, 1.65, 20);
  t(s, 'Our contribution surrounds the model.', 0.9, 6.25, 11.6, 0.5, 25, { color: C.ours });
  note(s, 'Morph moves the same schematic network into a smaller central position. Amber identifies the parts we propose to implement, rather than changes to the model weights. The left adapter exports and packages checked proof context plus a typed block catalogue. Regex can classify exported event labels and suggest candidate blocks. The right side validates the generated scene, renders accepted operations and records human choices. Semantic checks cover references, type/domain information and scope; they do not certify every sentence or analogy. The model-facing contract and renderer are the central engineering interface. All components are proposed, not implemented.', ['lean', 'check', 'widgets']);
}
{
  const s = base('Implementation · the shared interface', 'The scene plan is our shared interface', 12);
  rect(s, 0.82, 2.25, 6.0, 3.9);
  t(s, '{\n  "kind": "expression",\n  "expressionId": "goal-0",\n  "eventId": "event-0",\n  "scopeId": "root",\n  "allowedActions": ["move", "inspect"]\n}',
    1.08, 2.52, 5.5, 3.2, 18, { fontFace: 'Consolas', color: C.lean, lineSpacingMultiple: 1.2 });
  ['Known source references', 'Allowed mathematical moves', 'Types and scope preserved'].forEach((v, i) => {
    dot(s, 7.44, 2.7 + i * 1.11, 0.19, C.ours);
    t(s, v, 7.92, 2.49 + i * 1.11, 4.53, 0.8, 23);
  });
  t(s, 'Illustrative node fragment; the full contract is in the development guide.', 0.91, 6.42, 11.5, 0.3, 14, { color: C.muted });
  note(s, 'The development guide specifies ProofRecord, BlockSpec and ScenePlan. This slide shows only an illustrative node fragment, not a complete valid plan or an exported result. The backend checks version/hash, source IDs, types, local scopes and catalogue actions before the frontend renders it. Moving a tile changes layout; a mathematical transformation requires a supported operation and proof event. Proposed stack: Lean exporter, Python/FastAPI/Pydantic contracts and a React/TypeScript/SVG renderer. These choices must be tested in the first integration spike.');
}
{
  const s = base('Development · the first vertical slice', 'Build one complete explanation loop first', 13);
  const stages = [
    ['Check', 'Two proofs', C.lean], ['Export', 'proof.json', C.lean],
    ['Generate', 'scene.json', C.model], ['Validate', 'Accepted plan', C.ours], ['Render', 'Interactive scene', C.ours],
  ];
  stages.forEach(([a, b, colour], i) => {
    const x = 0.78 + i * 2.46;
    rect(s, x, 2.63, 2.16, 1.78);
    t(s, a, x + 0.14, 2.84, 1.88, 0.65, 23, { bold: true, color: colour, align: 'center' });
    t(s, b, x + 0.14, 3.57, 1.88, 0.72, 18, { align: 'center' });
    if (i < 4) ln(s, x + 2.21, 3.52, x + 2.4, 3.52, C.line, undefined, true);
  });
  t(s, 'First render a reviewed fixture. Then add generation.', 0.9, 5.26, 11.5, 0.8, 27, { bold: true });
  t(s, 'Done means: source inspection, one useful manipulation and exact replay.', 0.9, 6.24, 11.4, 0.52, 21);
  note(s, 'Do not start by building a general proof visualiser. Select two small existing proofs, ideally a short equality and induction example. Build and inspect the source, then export usable context. Implement a hand-authored fixture scene and a validator before connecting the model. Only then add bounded generation and repair. Save accepted scenes so the demonstration replays without a live API call. The development guide gives proposed modules, contracts, acceptance checks and fallbacks. No application is implemented by this presentation.');
}
{
  const s = base('Planning · checkpoints', 'Six weeks from source proofs to a tested demo', 14);
  const milestones = [
    ['25 Oct–1 Nov', 'Proofs + exporter', 'Two usable records'],
    ['2–8 Nov', 'Blocks + fixture UI', 'Inspect and manipulate'],
    ['9–15 Nov', 'Model + validation', 'Generated scene loop'],
    ['16–22 Nov', 'Integration + tasks', 'Review the study design'],
    ['23–29 Nov', 'Pilot + evidence', 'Score and log failures'],
    ['30 Nov–7 Dec', 'Freeze + demo', 'Live run and replay'],
  ];
  milestones.forEach(([date, title, out], i) => {
    const col = i % 3, row = Math.floor(i / 3), x = 0.88 + col * 4.16, y = 2.16 + row * 1.85;
    dot(s, x, y + 0.1, 0.2, i < 2 ? C.lean : i < 4 ? C.model : C.ours, `wipe_${row + 1}_dot${i}`);
    if (col < 2) ln(s, x + 0.35, y + 0.2, x + 3.75, y + 0.2, C.line, `wipe_${row + 1}_line${i}`);
    t(s, date, x, y + 0.42, 3.65, 0.44, 19, { color: C.muted });
    t(s, title, x, y + 0.94, 3.65, 0.57, 24, { bold: true });
    t(s, out, x, y + 1.52, 3.65, 0.43, 18);
  });
  t(s, '8–23 December: analysis, report and reproducibility buffer.', 0.89, 6.48, 11.45, 0.3, 18, { color: C.ours });
  note(s, 'These are proposed engineering checkpoints based on the supplied course schedule, not verified portal entries. Week one freezes usable proof input and a shared contract. Week two builds the fixture renderer and validator in parallel. Week three connects one pretrained model and bounded repair. Week four integrates and prepares reviewed tasks. Week five runs a small consenting pilot if recruitment permits. Week six freezes the demonstration, with demo slides due 7 December. Keep the remaining time for analysis and the final report due 23 December at 23:59. The guide contains acceptance criteria and what to cut if time becomes short.');
}
{
  const s = base('Planning · ownership and dependencies', 'Parallel work starts after the shared contract', 15);
  const work = [
    ['Formal source', 'Proof selections + export', C.lean],
    ['Model + contracts', 'Scene plans + validator', C.model],
    ['Interaction', 'SVG scenes + controls', C.ours],
    ['Evaluation', 'Tasks, evidence + replay', C.ours],
  ];
  work.forEach(([title, out, colour], i) => {
    const x = 0.85 + i * 3.12;
    dot(s, x + 1.07, 2.45, 0.42, colour);
    if (i < 3) ln(s, x + 1.63, 2.66, x + 2.85, 2.66, C.line);
    t(s, title, x, 3.18, 2.75, 1.0, 26, { bold: true, color: colour, align: 'center' });
    t(s, out, x, 4.5, 2.75, 0.92, 21, { align: 'center' });
  });
  t(s, 'Export and scene schema first. Generation and rendering can then run in parallel.', 0.91, 5.96, 11.4, 0.8, 24);
  note(s, 'Responsibilities are proposed roles, not assigned people. For a two-person team, combine formal source with validation, and model orchestration with rendering; share evaluation and mathematical review. The shared scene contract is the coordination point. The critical dependency is obtaining reliable proof context. Source extraction blocks grounding; model access and budget block generation; reviewed tasks and consenting recruitment block the user study. The roadmap guide specifies handoffs and acceptance checks.');
}
{
  const s = base('Evaluation', 'Understanding is the outcome we test', 16);
  rect(s, 0.9, 2.3, 5.35, 1.25, C.panel);
  rect(s, 6.72, 2.3, 5.65, 1.25, C.purple);
  t(s, 'Fixed explanation', 1.15, 2.6, 4.85, 0.6, 27, { bold: true, align: 'center' });
  t(s, 'GenAI-composed view', 6.97, 2.6, 5.15, 0.6, 27, { bold: true, color: C.model, align: 'center' });
  t(s, 'Explain why a step works.', 0.96, 4.26, 11.2, 0.7, 29, { color: C.lean, bold: true });
  t(s, 'Apply the idea to a related problem.', 0.96, 5.17, 11.2, 0.7, 29, { bold: true });
  t(s, 'Score mathematical faithfulness separately from comprehension and preference.', 0.96, 6.38, 11.2, 0.35, 19, { color: C.muted });
  note(s, 'Use technical ablations to separate better grounding from visual composition, then select two principal conditions for a small counterbalanced pilot with matched proofs. An expert rubric scores reconstruction, necessary assumptions and bounded transfer. Experts also assess unsupported mathematical claims, domain and scope errors, misleading visual operations and missing conditions. Record user edits and selected alternatives as evidence about explanation authoring. Confidence and attractive visuals alone do not establish understanding. Sample size and recruitment are not yet fixed.');
}
{
  const s = base('Development · fallbacks', 'Keep the smallest complete system working', 17);
  const rows = [
    ['Export integration stalls', 'Use reviewed cached proof records'],
    ['The model proposes an invalid scene', 'One repair, then a disclosed fixed view'],
    ['The project grows beyond the team', 'Keep two proofs and the core block set'],
  ];
  rows.forEach(([risk, fallback], i) => {
    const y = 2.25 + i * 1.35;
    t(s, risk, 0.92, y, 5.3, 0.85, 24, { bold: true });
    ln(s, 6.33, y + 0.43, 6.9, y + 0.43, C.ours, undefined, true);
    t(s, fallback, 7.18, y, 5.12, 0.85, 23, { color: C.ours });
  });
  t(s, 'Log rejected attempts and fallbacks; do not count them as successful generation.', 0.94, 6.47, 11.3, 0.3, 18, { color: C.muted });
  note(s, 'The fallback preserves the core research task. Cached records must come from pinned checked sources, with manual annotations labelled and reviewed if needed. Keep opaque events opaque rather than inventing their substeps. Planning uses at most one initial generation and one repair within configured time and token limits. A cached scene or fixed proof view is disclosed as a fallback. Save rejected attempts. If time runs short, cut hardware, advanced proofs, extra representations and corpus growth before cutting validation or replay.');
}
{
  const s = base('The next step', 'Make verified ideas usable by people', 18);
  t(s, 'Two Lean proofs.\nOne complete explanation loop.', 0.87, 2.14, 11.5, 1.65, 39, { bold: true });
  const items = [['Screen objects', C.lean], ['Tangible pieces', C.model], ['Advanced proof ideas', C.ours]];
  items.forEach(([v, c], i) => {
    const x = 0.94 + i * 4.1;
    dot(s, x, 4.8, 0.34, c);
    if (i < 2) ln(s, x + 0.5, 4.97, x + 3.7, 4.97, C.line, undefined, true);
    t(s, v, x, 5.48, 3.65, 0.9, 25, { bold: true, color: c });
  });
  note(s, 'The first deliverable is a small end-to-end system for two existing proofs. Longer-term directions include tangible pieces sharing the same block meanings and the explanation of a bounded region of an advanced AI-produced proof, with a domain expert. Helping people develop new mathematics is the ambition, while the first evaluation measures explanation quality, understanding and bounded transfer. The development guide is the practical companion to this deck.');
}
{
  const s = base('Reference appendix', 'Sources and proposal status', 19);
  const list = [['OpenAI mathematics release', 'openai'], ['Lean elaboration and proof states', 'lean'],
    ['Lean proof validation', 'check'], ['Paperproof', 'paper'], ['LeanTutor', 'tutor'],
    ['ProofWidgets4', 'widgets'], ['mathlib4', 'mathlib'], ['Creativity support tools', 'creativity']];
  list.forEach(([label, key], i) => {
    const x = i < 4 ? 0.95 : 7.0, y = 2.18 + (i % 4) * 0.93;
    dot(s, x, y + 0.2, 0.14, i < 4 ? C.lean : C.model);
    t(s, label, x + 0.35, y, 5.05, 0.66, 22, { hyperlink: { url: refs[key] } });
  });
  t(s, 'Proposed system and candidate scenes. Created with Codex assistance.', 0.95, 6.43, 11.35, 0.4, 19, { color: C.muted });
  note(s, 'Titles are clickable. These sources support motivation, existing work and technical grounding, not results from our unbuilt system. The deck and accompanying development guide were prepared with Codex assistance. All native diagrams are original candidate designs. Libron is embedded with its licence retained in the source assets. No local Lean verification, prototype implementation, user-study outcome or course submission is claimed.', Object.keys(refs));
}

pptx.writeFile({ fileName: path.join(__dirname, 'proof-explanation-studio.pptx') });
require('node:fs').writeFileSync(path.join(__dirname, 'animation-plan.json'),
  JSON.stringify({ morphSlides, morphDuration: 1.15, entranceDuration: 0.5 }, null, 2) + '\n');
