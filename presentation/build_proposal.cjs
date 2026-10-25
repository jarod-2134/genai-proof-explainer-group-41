const pptxgen = require('pptxgenjs');
const path = require('node:path');

const pptx = new pptxgen();
pptx.layout = 'LAYOUT_WIDE';
pptx.author = 'GenAI project team';
pptx.subject = 'Research proposal: generative explanations of existing Lean proofs';
pptx.title = 'Proof Explanation Studio';
pptx.company = 'Generative AI research project';
pptx.lang = 'en-GB';
pptx.theme = {
  headFontFace: 'Libron', bodyFontFace: 'Libron', lang: 'en-GB',
};

const C = {
  ink: '172C37', teal: '176B6B', plum: '7652A2', grey: '52636D',
  paleTeal: 'E7F2F1', palePlum: 'F0EBF6', paper: 'FFFFFF', mist: 'F3F6F7',
  line: 'CBD7DC', light: 'D7E4E8',
};
const S = pptx.ShapeType;
const sources = [
  ['OpenAI', 'Mathematics release, 6 October 2026', 'https://openai.com/index/sharing-ai-progress-in-mathematics/'],
  ['Lean Reference', 'Proof states and elaboration', 'https://lean-lang.org/doc/reference/latest/Elaboration-and-Compilation/'],
  ['Lean Reference', 'Checking proof artifacts and assumptions', 'https://lean-lang.org/doc/reference/latest/ValidatingProofs/'],
  ['Paperproof', 'Lean goals, hypotheses and scopes', 'https://github.com/Paper-Proof/paperproof'],
  ['LeanTutor', 'Verified AI proof tutor', 'https://arxiv.org/abs/2506.08321'],
  ['ProofWidgets4', 'Lean 4 user-interface widgets', 'https://github.com/leanprover-community/ProofWidgets4'],
  ['mathlib4', 'Candidate formal-proof library', 'https://github.com/leanprover-community/mathlib4'],
  ['Ben Shneiderman', 'Creativity support tools (2007)', 'https://doi.org/10.1145/1323688.1323689'],
];

function text(slide, value, x, y, w, h, size = 22, extra = {}) {
  slide.addText(value, {
    x, y, w, h, fontFace: 'Libron', fontSize: size, color: C.ink,
    margin: 0, breakLine: false, valign: 'mid', paraSpaceAfter: 0,
    lineSpacingMultiple: 1.08, ...extra,
  });
}
function rect(slide, x, y, w, h, fill, line = fill, extra = {}) {
  slide.addShape(S.rect, { x, y, w, h, fill: { color: fill }, line: { color: line, width: 1 }, ...extra });
}
function line(slide, x1, y1, x2, y2, color = C.line, arrow = false) {
  slide.addShape(S.line, {
    x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1),
    flipH: x2 < x1, flipV: y2 < y1,
    line: { color, width: 1.4, beginArrowType: 'none', endArrowType: arrow ? 'triangle' : 'none' },
  });
}
function base(title, number, refs = '') {
  const slide = pptx.addSlide();
  slide.background = { color: C.paper };
  text(slide, title, 0.6, 0.48, 12.1, 0.95, 34, { bold: true });
  text(slide, 'Proof Explanation Studio', 0.6, 7.02, 5.3, 0.22, 11, { color: C.grey });
  if (refs) text(slide, refs, 8.0, 7.02, 3.6, 0.22, 11, { color: C.grey, align: 'right' });
  text(slide, String(number).padStart(2, '0'), 12.2, 7.0, 0.5, 0.25, 12, { color: C.grey, align: 'right' });
  return slide;
}
function notes(slide, prose, ids = []) {
  const references = ids.map(id => `[${id}] ${sources[id - 1][0]}: ${sources[id - 1][2]}`).join('\n');
  slide.addNotes(prose + (references ? '\n\nSources\n' + references : ''));
}
function node(slide, label, x, y, w, fill = C.paleTeal, color = C.teal) {
  rect(slide, x, y, w, 0.63, fill);
  text(slide, label, x + 0.14, y + 0.1, w - 0.28, 0.4, 19, { color, bold: true, align: 'center' });
}

// 1. The proof modules and tangible-looking tiles form the deck's visual vocabulary.
{
  const slide = pptx.addSlide();
  slide.background = { color: C.ink };
  text(slide, 'Proof Explanation\nStudio', 0.65, 0.86, 7.3, 1.65, 43, { bold: true, color: C.paper });
  text(slide, 'From Lean proofs to\nhuman understanding', 0.68, 2.77, 7.15, 1.25, 30, { color: C.paper });
  text(slide, 'GenAI composes explanations from\nsource-linked mathematical building blocks.', 0.69, 4.43, 7.1, 1.05, 22, { color: C.light });
  text(slide, 'Generative AI research proposal\nOctober 2026', 0.69, 6.32, 6.9, 0.6, 15, { color: C.light });

  const x = 8.83, y = 1.44, cell = 0.67;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      rect(slide, x + col * (cell + 0.06), y + row * (cell + 0.06), cell, cell,
        col < 2 ? '69ACA8' : 'B09ACF');
    }
  }
  line(slide, 9.07, 4.67, 11.58, 4.67, C.light, true);
  text(slide, 'Formal structure', 8.7, 5.12, 3.6, 0.5, 23, { color: C.paper, bold: true, align: 'center' });
  text(slide, 'Creative composition', 8.7, 5.76, 3.6, 0.5, 23, { color: C.paper, align: 'center' });
  notes(slide, 'Our proposal starts from an existing Lean proof and asks how a person can understand the reasoning well enough to explain or reuse it. We want GenAI to compose explanations using meaningful mathematical and visual pieces. The first version uses manipulable screen objects. Tangible pieces are a later extension. This deck describes a research proposal; the extractor, interface and study have not been implemented. The diagrams are original design illustrations. Suggested speaking time: about 40 seconds.');
}

// 2. A small illustrative Lean term gives the explanation problem a concrete object.
{
  const slide = base('A checked proof still needs a human explanation', 2, 'Sources [1–3]');
  rect(slide, 0.65, 1.9, 6.25, 3.55, C.ink);
  text(slide, 'Illustrative Lean source', 0.92, 2.13, 5.65, 0.38, 16, { color: C.light });
  const code = 'example (P Q : Prop) :\n  And P Q -> And Q P := by\n  intro h\n  exact And.intro h.right h.left';
  text(slide, code, 0.94, 2.92, 5.65, 1.7, 19, { fontFace: 'Consolas', color: C.paper, valign: 'top', lineSpacingMultiple: 1.2 });
  text(slide, 'Which assumption\npermits this step?', 7.65, 2.18, 4.85, 1.15, 27, { bold: true });
  text(slide, 'Can I use the idea\nin another problem?', 7.65, 3.83, 4.85, 1.1, 27, { color: C.teal, bold: true });
  text(slide, 'AI-produced formal proofs make explanation an increasingly relevant task.', 0.68, 5.9, 11.9, 0.63, 22);
  notes(slide, 'This small Lean example says that from both P and Q we can obtain both Q and P. The code introduces a hypothesis and constructs a pair in the opposite order. It is included only as an illustrative source fragment and has not been checked locally for this project. A checked proof answers a formal validity question, but a reader still needs an explanation of the assumptions, the central move and when it can be reused. OpenAI\'s October release includes Lean formalizations and discusses improving human understanding. Its collection also contains results at different verification stages, so we must select and validate the particular artifacts we use. Suggested time: 45 seconds.', [1, 2, 3]);
}

// 3. The formal pipeline and the two kinds of validation are distinct.
{
  const slide = base('Lean supplies the mathematical structure', 3, 'Sources [2, 3]');
  const stages = [
    ['Lean proof', 'Goals, hypotheses\nand types', C.paleTeal, C.teal],
    ['Proof record', 'Source references\nand scopes', C.paleTeal, C.teal],
    ['GenAI', 'Composes text\nand scene plans', C.palePlum, C.plum],
    ['Display', 'Source-linked\nuser interaction', C.mist, C.ink],
  ];
  stages.forEach((stage, i) => {
    const x = 0.65 + i * 3.12;
    rect(slide, x, 2.13, 2.65, 1.75, stage[2]);
    text(slide, stage[0], x + 0.18, 2.35, 2.29, 0.48, 23, { bold: true, color: stage[3], align: 'center' });
    text(slide, stage[1], x + 0.18, 3.0, 2.29, 0.66, 18, { color: stage[3], align: 'center' });
    if (i < 3) line(slide, x + 2.73, 3.0, x + 3.03, 3.0, C.grey, true);
  });
  line(slide, 4.95, 3.98, 4.95, 4.48, C.teal);
  text(slide, 'Regex proposes matches', 2.7, 4.57, 4.5, 0.75, 20, { color: C.teal, align: 'center' });
  line(slide, 10.9, 3.98, 10.9, 4.48, C.grey);
  text(slide, 'Semantic checks preserve\nreferences, types and scope', 8.3, 4.58, 4.4, 0.85, 21, { align: 'center' });
  text(slide, 'The source proof and the generated explanation need separate evaluation.', 0.69, 5.91, 11.95, 0.82, 22, { bold: true });
  notes(slide, 'Lean already has the parser, elaborator and kernel. We propose exporting the types, hypotheses, goals and source-linked information that Lean makes available. A compact record then grounds the language model. Regex has a useful supporting role in recognising labels and suggesting candidate building blocks. A keyword such as induction does not by itself establish the mathematical structure. We validate scene references, types and scope before rendering, but those structural checks cannot certify every explanatory sentence or analogy. The first technical milestone is obtaining reliable exports for two small proofs. Suggested time: 55 seconds.', [2, 3]);
}

// 4. The model's choices are visible, while block meanings remain explicit.
{
  const slide = base('Meaningful pieces give GenAI room to compose', 4);
  node(slide, 'Assumption', 0.75, 2.1, 2.48);
  node(slide, 'Rewrite', 0.75, 3.12, 2.48);
  node(slide, 'Branch', 0.75, 4.14, 2.48);
  line(slide, 3.5, 2.41, 4.28, 3.46, C.grey);
  line(slide, 3.5, 3.43, 4.28, 3.46, C.grey);
  line(slide, 3.5, 4.45, 4.28, 3.46, C.grey);
  line(slide, 4.28, 3.46, 5.1, 3.46, C.plum, true);
  rect(slide, 5.32, 1.96, 3.2, 3.36, C.paleTeal);
  text(slide, 'Defined meanings', 5.58, 2.12, 2.68, 1.0, 26, { color: C.teal, bold: true });
  text(slide, 'Types\nSource links\nLocal scope', 5.58, 3.27, 2.68, 1.7, 21, { color: C.teal, lineSpacingMultiple: 1.2 });
  rect(slide, 8.94, 1.96, 3.62, 3.36, C.palePlum);
  text(slide, 'Open composition', 9.2, 2.12, 3.1, 1.0, 26, { color: C.plum, bold: true });
  text(slide, 'View and layout\nDetail and emphasis\nExamples and pace', 9.2, 3.27, 3.1, 1.7, 21, { color: C.plum, lineSpacingMultiple: 1.2 });
  text(slide, 'The user asks, manipulates and revises the explanation.', 0.75, 5.98, 11.8, 0.62, 25, { bold: true });
  notes(slide, 'We want structured freedom. The pieces have mathematical meanings, such as an assumption with a scope or a transformation justified by an equality. Within those meanings, GenAI can choose how to group steps, which supported representation to use, how much detail to provide and which examples to add. The user can ask why a step is allowed, request another view and edit the resulting explanation. We begin with a small vocabulary needed by selected proofs. The longer-term aim is for the same identities and operations to support screen objects and tangible pieces. Suggested time: 50 seconds.');
}

// 5. Native tiles remain editable, and the intuition is not passed off as a proof trace.
{
  const slide = base('One theorem, several explanation layers', 5);
  text(slide, 'a × (b + c) = a × b + a × c', 0.75, 1.65, 11.8, 0.7, 31, { fontFace: 'Cambria Math' });
  const x = 1.05, y = 2.94, cw = 0.69, ch = 0.69, gap = 0.045;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 7; col++) {
      rect(slide, x + col * (cw + gap), y + row * (ch + gap), cw, ch,
        col < 4 ? '71AAA6' : 'AF99C9');
    }
  }
  text(slide, 'b', 1.1, 2.35, 2.8, 0.5, 23, { fontFace: 'Cambria Math', align: 'center' });
  text(slide, 'c', 4.05, 2.35, 2.03, 0.5, 23, { fontFace: 'Cambria Math', align: 'center' });
  text(slide, 'a', 0.56, 3.8, 0.33, 0.4, 23, { fontFace: 'Cambria Math' });
  text(slide, 'Visual intuition: split and recombine', 0.76, 5.43, 5.7, 0.55, 21, { color: C.teal, bold: true });
  text(slide, 'Illustration: 3 × (4 + 3) = 12 + 9', 0.76, 6.08, 5.9, 0.4, 17, { color: C.grey, fontFace: 'Cambria Math' });

  text(slide, 'If the source uses induction', 7.14, 2.58, 5.15, 0.5, 24, { bold: true });
  node(slide, 'Base case', 7.18, 3.42, 2.05, C.mist, C.ink);
  node(slide, 'Successor step', 9.79, 3.42, 2.63, C.mist, C.ink);
  line(slide, 9.35, 3.73, 9.66, 3.73, C.grey, true);
  text(slide, 'Explain its base case\nand successor step\nas the source derivation.', 7.16, 4.35, 5.15, 1.45, 24);
  text(slide, 'Candidate design over natural numbers. No Lean theorem selected or checked locally yet.', 0.77, 6.63, 11.8, 0.24, 12, { color: C.grey });
  notes(slide, 'This is a candidate visual design for distributivity over natural numbers, not an output from a working system. The rectangle has three rows, with four columns on the left and three on the right. It illustrates one instance. The general statement also includes zero-sized cases and cannot be established just by showing a few numeric arrangements. Crucially, if the Lean source proves the theorem using induction, our source-faithful explanation needs to expose that base case and successor argument. The rectangle may provide an additional intuition or a different proof idea. Those roles need clear labels. Suggested time: 60 seconds.');
}

// 6. Related systems are comparisons, not evidence of an unoccupied research space.
{
  const slide = base('Existing systems provide strong comparisons', 6, 'Sources [4–6]');
  const rows = [
    ['Paperproof', 'Goals and scopes', C.paleTeal],
    ['LeanTutor', 'Checking and feedback', C.mist],
    ['ProofWidgets4', 'Lean UI toolkit', C.mist],
  ];
  rows.forEach((r, i) => {
    const y = 1.92 + i * 1.32;
    rect(slide, 0.73, y, 6.05, 1.02, r[2]);
    text(slide, r[0], 0.96, y + 0.1, 2.75, 0.76, 21, { bold: true });
    text(slide, r[1], 3.95, y + 0.1, 2.62, 0.76, 20);
  });
  text(slide, 'Our proposed focus', 7.62, 2.0, 4.8, 0.65, 28, { color: C.plum, bold: true });
  text(slide, 'Generative composition,\nsteered by the user.', 7.62, 3.0, 4.8, 1.3, 26);
  node(slide, 'Source', 7.7, 4.8, 1.75);
  node(slide, 'Choices', 10.38, 4.8, 1.89, C.palePlum, C.plum);
  line(slide, 9.6, 5.12, 10.22, 5.12, C.grey, true);
  text(slide, 'Study the added value of composition and human control.', 0.76, 6.23, 11.6, 0.5, 22, { bold: true });
  notes(slide, 'The proposal builds on existing work. Paperproof provides a close visual baseline by showing Lean goals, hypotheses and scopes. LeanTutor combines formalisation and checking with feedback and next-step assistance. ProofWidgets4 is a possible route for Lean interface integration, rather than a dependency we have already selected. Our focus is whether generative composition of explanations and representations adds value for the human author or reader. We should not claim that proof visualisation or proof tutoring is new. The assignment allows careful reimplementation or comparison. Suggested time: 45 seconds.', [4, 5, 6]);
}

// 7. The conditions separate grounding from the use of a visual vocabulary.
{
  const slide = base('Can people reconstruct and reuse the reasoning?', 7);
  text(slide, 'Planned comparisons', 0.75, 1.73, 11.7, 0.46, 21, { color: C.grey });
  const conditions = [
    ['Text', 'Source + LLM', C.mist],
    ['Fixed view', 'Fixed structure', C.paleTeal],
    ['Grounded text', 'Record + LLM', C.paleTeal],
    ['GenAI + blocks', 'Interactive scenes', C.palePlum],
  ];
  conditions.forEach((c, i) => {
    const x = 0.75 + i * 3.11;
    rect(slide, x, 2.4, 2.62, 1.29, c[2]);
    text(slide, c[0], x + 0.12, 2.48, 2.38, 0.62, 21, { bold: true, align: 'center' });
    text(slide, c[1], x + 0.12, 3.11, 2.38, 0.5, 15.5, { align: 'center' });
  });
  text(slide, 'Explain why a step is valid', 0.79, 4.48, 5.65, 0.75, 26, { bold: true });
  text(slide, 'Use the idea in a related task', 6.88, 4.32, 5.65, 1.05, 26, { color: C.teal, bold: true });
  text(slide, 'Assess faithfulness separately from understanding and preference.', 0.79, 5.76, 11.72, 0.67, 23);
  text(slide, 'Matched proofs and counterbalanced order. User edits show how authoring works.', 0.79, 6.5, 11.7, 0.3, 15, { color: C.grey });
  notes(slide, 'Our evaluation needs to distinguish a persuasive presentation from understanding. These four staged conditions separate raw text, fixed structure, generative text grounded in the proof record, and the full block-composition interface. We can run technical ablations first, then use two principal conditions in a small counterbalanced user pilot. Ask participants to reconstruct a step, identify the required assumption or solve a related task. Experts separately assess faithfulness and misleading visual operations. Record substantive user edits and chosen variants to study creativity support. Sample sizes and recruitment remain planning decisions; no experiment has been run. Suggested time: 55 seconds.');
}

// 8. The timeline keeps the first implementation and the tangible extension separate.
{
  const slide = base('A small complete workflow comes first', 8, 'Course schedule; source [7]');
  const milestones = [
    ['Late October', 'Two source proofs', 'Pin, build and export'],
    ['November', 'Blocks and interaction', 'Compose, inspect and revise'],
    ['Late November', 'Pilot evaluation', 'Understanding and faithfulness'],
    ['December', 'Demo and report', 'Slides 7 Dec; report 23 Dec'],
  ];
  line(slide, 1.05, 3.0, 12.1, 3.0, C.line);
  milestones.forEach((m, i) => {
    const x = 0.78 + i * 3.12;
    rect(slide, x + 0.06, 2.88, 0.24, 0.24, i === 0 ? C.teal : C.plum);
    text(slide, m[0], x, 2.11, 2.6, 0.45, 21, { color: C.grey });
    text(slide, m[1], x, 3.45, 2.62, 0.84, 24, { bold: true });
    text(slide, m[2], x, 4.5, 2.62, 0.79, 19);
  });
  node(slide, 'Screen objects first', 1.02, 5.97, 4.2);
  node(slide, 'Tangible pieces later', 8.09, 5.97, 4.2, C.palePlum, C.plum);
  line(slide, 5.53, 6.28, 7.78, 6.28, C.grey, true);
  text(slide, 'Shared block identities and mathematical operations', 4.03, 5.34, 5.8, 0.39, 15, { color: C.grey, align: 'center' });
  notes(slide, 'The immediate milestone is a complete small workflow for two inspectable Lean proofs. Select examples from a documented source such as mathlib and check the applicable licence, toolchain, dependencies and proof-validation requirements. Add only the visual blocks those examples need. November is for implementation and a pilot, with the course demonstration and final report in December. The source schedule lists demo slides on 7 December and the final report on 23 December; the live portal should be checked before submission. Tangible pieces and advanced AI-produced research proofs are extensions after the screen-based system has been evaluated. Suggested time: 45 seconds.', [7]);
}

// 9. Compact clickable references make the file self-contained for the team.
{
  const slide = base('Sources and project status', 9);
  sources.forEach((s, i) => {
    const col = i < 4 ? 0 : 1;
    const row = i % 4;
    const x = 0.76 + col * 6.2;
    const y = 1.7 + row * 1.05;
    rect(slide, x, y + 0.06, 0.42, 0.42, C.paleTeal);
    text(slide, String(i + 1), x + 0.05, y + 0.1, 0.32, 0.29, 15, { color: C.teal, bold: true, align: 'center' });
    text(slide, s[0], x + 0.62, y, 5.13, 0.37, 21, { bold: true, hyperlink: { url: s[2] } });
    text(slide, s[1], x + 0.62, y + 0.43, 5.13, 0.59, 16, { color: C.grey });
  });
  rect(slide, 0.77, 6.08, 11.8, 0.67, C.mist);
  text(slide, 'Proposal developed with Codex assistance. No prototype or study results are claimed.', 0.98, 6.21, 11.38, 0.34, 17);
  notes(slide, 'All source titles on this slide are clickable. References support background and technical feasibility, not outcomes of our unbuilt system. Original visuals were created for this proposal. The deck, outline and research plan were developed with Codex assistance and require the team\'s review before course submission. The Libron font files are included with their SIL Open Font License and embedded in the delivered presentation where supported by PowerPoint. No application, Lean exporter or user study is claimed to exist.', [1, 2, 3, 4, 5, 6, 7, 8]);
}

pptx.writeFile({ fileName: path.join(__dirname, 'proof-explanation-proposal.pptx') });
