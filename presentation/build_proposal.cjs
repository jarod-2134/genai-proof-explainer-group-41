const pptxgen = require('pptxgenjs');
const path = require('node:path');

const pptx = new pptxgen();
pptx.layout = 'LAYOUT_WIDE';
pptx.author = 'GenAI project team';
pptx.title = 'From Lean proofs to human understanding';
pptx.subject = 'Generative visual explanations of mathematical proofs';
pptx.lang = 'en-GB';
pptx.theme = { headFontFace: 'Libron', bodyFontFace: 'Libron', lang: 'en-GB' };

const C = {
  ink: '172C37', teal: '176B6B', plum: '7652A2', grey: '53656D',
  pale: 'E8F2F1', lavender: 'F0EBF6', white: 'FFFFFF', tile: '78AAA6',
  newTile: 'AD97C6', line: 'B7C7CC',
};
const S = pptx.ShapeType;
const sources = {
  openai: 'https://openai.com/index/sharing-ai-progress-in-mathematics/',
  lean: 'https://lean-lang.org/doc/reference/latest/Elaboration-and-Compilation/',
  checking: 'https://lean-lang.org/doc/reference/latest/ValidatingProofs/',
  paperproof: 'https://github.com/Paper-Proof/paperproof',
  tutor: 'https://arxiv.org/abs/2506.08321',
  widgets: 'https://github.com/leanprover-community/ProofWidgets4',
  mathlib: 'https://github.com/leanprover-community/mathlib4',
  creativity: 'https://doi.org/10.1145/1323688.1323689',
};

function text(slide, value, x, y, w, h, size = 26, extra = {}) {
  slide.addText(value, {
    x, y, w, h, fontFace: 'Libron', fontSize: size, color: C.ink,
    margin: 0, valign: 'mid', lineSpacingMultiple: 1.06,
    paraSpaceAfter: 0, ...extra,
  });
}
function box(slide, x, y, w, h, fill, name) {
  slide.addShape(S.rect, { x, y, w, h, objectName: name,
    fill: { color: fill }, line: { color: fill, width: 0.4 } });
}
function arrow(slide, x1, y1, x2, y2, name) {
  slide.addShape(S.line, {
    x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1),
    flipH: x2 < x1, flipV: y2 < y1, objectName: name,
    line: { color: C.line, width: 1.5, endArrowType: 'triangle' },
  });
}
function base(title, n) {
  const slide = pptx.addSlide();
  slide.background = { color: C.white };
  text(slide, title, 0.85, 0.63, 11.65, 0.9, 36, { bold: true });
  text(slide, String(n), 12.0, 7.0, 0.48, 0.25, 12, { color: C.grey, align: 'right' });
  return slide;
}
function notes(slide, prose, refs = []) {
  slide.addNotes(prose + '\n\nSources\n' + refs.map(k => sources[k]).join('\n'));
}
function pair(slide, labels, x, y, prefix = '') {
  labels.forEach((label, i) => {
    const fill = label === 'P' ? C.pale : C.lavender;
    box(slide, x + i * 1.6, y, 1.36, 1.36, fill, prefix + 'box_' + i);
    text(slide, label, x + i * 1.6, y + 0.22, 1.36, 0.9, 40,
      { bold: true, color: label === 'P' ? C.teal : C.plum, align: 'center', objectName: prefix + 'label_' + i });
  });
}
function grid(slide, nrows, ncols, x, y, cell, colour, prefix) {
  for (let r = 0; r < nrows; r++) {
    for (let c = 0; c < ncols; c++) {
      const fill = typeof colour === 'function' ? colour(r, c) : colour;
      box(slide, x + c * (cell + 0.035), y + r * (cell + 0.035), cell, cell, fill, `${prefix}tile_${r}_${c}`);
    }
  }
}

{
  const slide = pptx.addSlide();
  slide.background = { color: C.white };
  text(slide, 'From Lean proofs\nto human understanding', 0.85, 0.88, 11.65, 1.95, 44, { bold: true });
  text(slide, 'GenAI explains with mathematical building blocks.', 0.88, 3.13, 11.3, 0.72, 27);
  text(slide, 'Lean proof', 1.05, 5.02, 3.05, 0.7, 30, { bold: true });
  arrow(slide, 4.45, 5.38, 7.0, 5.38, 'title_arrow');
  text(slide, 'GenAI', 4.92, 4.75, 1.7, 0.45, 21, { color: C.grey, align: 'center' });
  pair(slide, ['P', 'Q'], 8.1, 4.7, 'title_');
  text(slide, 'Research proposal · Generative AI', 0.89, 6.95, 9.7, 0.3, 15, { color: C.grey });
  notes(slide, 'We want to turn existing Lean proofs into explanations that people can understand, manipulate and reuse. GenAI receives a mathematical structure and a vocabulary of meaningful pieces, then chooses how to explain it. Begin with the examples rather than a description of the assignment. OpenAI\'s October mathematics release is part of the motivation: it shares formal artifacts and explicitly discusses deeper human understanding. Its collection includes results at different verification stages, so selected artifacts still need checking. This remains a proposed system. All visuals in this deck are original candidate designs; no prototype or user study is claimed. Prepared with Codex assistance.', ['openai', 'creativity']);
}

{
  const slide = base('A proof can be a simple rearrangement', 2);
  text(slide, 'P ∧ Q → Q ∧ P', 0.9, 1.8, 11.3, 0.8, 34, { fontFace: 'Cambria Math' });
  pair(slide, ['P', 'Q'], 1.15, 3.12, 'given_');
  text(slide, 'We have P and Q.', 0.98, 4.86, 4.2, 0.65, 26);
  arrow(slide, 5.1, 3.81, 7.03, 3.81, 'reveal_1_arrow');
  pair(slide, ['Q', 'P'], 8.1, 3.12, 'reveal_1_');
  text(slide, 'Build Q and P.', 7.9, 4.86, 4.4, 0.65, 26, { objectName: 'reveal_1_caption' });
  text(slide, 'And.intro h.right h.left', 1.02, 6.05, 11.2, 0.6, 23,
    { fontFace: 'Consolas', color: C.grey, objectName: 'reveal_2_code' });
  notes(slide, 'The statement says that if we have both P and Q, we can construct both Q and P. Initially, only the given pair is visible. Click once to reveal the rearranged pair: the ingredients are unchanged, but their order changes. Click again to reveal the Lean construction. Here h is the original conjunction; h.right gives Q, h.left gives P, and And.intro constructs the new conjunction. This is conjunction elimination followed by introduction, not an arbitrary permission to reorder all mathematical operations. It is an illustrative Lean fragment and has not been checked locally for this project. The model could choose a pair-of-objects explanation or a more formal step explanation, depending on the user.', ['lean', 'checking']);
}

{
  const slide = base('A rewrite can look like splitting a rectangle', 3);
  text(slide, 'a × (b + c) = a × b + a × c', 0.9, 1.8, 11.3, 0.8, 32, { fontFace: 'Cambria Math' });
  grid(slide, 3, 7, 0.98, 3.0, 0.5, C.tile, 'whole_');
  text(slide, '3 × 7', 0.98, 4.97, 3.72, 0.6, 28, { fontFace: 'Cambria Math', align: 'center' });
  arrow(slide, 5.1, 3.82, 6.2, 3.82, 'reveal_1_arrow');
  grid(slide, 3, 4, 6.75, 3.0, 0.5, C.tile, 'reveal_1_left_');
  grid(slide, 3, 3, 9.4, 3.0, 0.5, C.newTile, 'reveal_1_right_');
  text(slide, '12', 6.75, 4.97, 2.1, 0.6, 28, { align: 'center', objectName: 'reveal_1_twelve' });
  text(slide, '+', 8.86, 3.52, 0.45, 0.6, 28, { align: 'center', objectName: 'reveal_1_plus' });
  text(slide, '9', 9.4, 4.97, 1.57, 0.6, 28, { align: 'center', objectName: 'reveal_1_nine' });
  text(slide, 'The objects stay the same. Their grouping changes.', 0.98, 6.13, 11.3, 0.67, 26, { objectName: 'reveal_1_caption' });
  notes(slide, 'This candidate visualisation illustrates distributivity over natural numbers. The whole rectangle has three rows and seven columns. Click to reveal the same twenty-one tiles split into groups of twelve and nine. This is the instance 3 times (4 plus 3) equals 12 plus 9. The symbolic equation above expresses the general theorem. One numeric picture alone does not prove that universal statement, and zero-sized cases also matter for natural numbers. If a chosen Lean proof uses a different strategy, such as induction, the rectangle is an additional intuition rather than a transcript of that proof. No particular Lean distributivity theorem has been selected or verified locally. The proposal is that GenAI can choose and compose this representation with explicit links to its mathematical meaning.');
}

{
  const slide = base('An induction step can look like growth', 4);
  text(slide, '1 + 3 + 5 = 3²', 0.9, 1.8, 11.3, 0.8, 34, { fontFace: 'Cambria Math' });
  grid(slide, 1, 1, 1.55, 3.8, 0.64, C.tile, 'square1_');
  text(slide, '1²', 1.22, 4.82, 1.3, 0.7, 29, { fontFace: 'Cambria Math', align: 'center' });
  arrow(slide, 2.9, 3.96, 4.3, 3.96, 'reveal_1_arrow');
  text(slide, '+3', 3.0, 3.12, 1.1, 0.6, 27, { color: C.plum, align: 'center', objectName: 'reveal_1_add' });
  grid(slide, 2, 2, 4.92, 3.125, 0.64, (r, c) => r === 1 || c === 1 ? C.newTile : C.tile, 'reveal_1_square_');
  text(slide, '2²', 4.92, 4.82, 1.32, 0.7, 29, { fontFace: 'Cambria Math', align: 'center', objectName: 'reveal_1_label' });
  arrow(slide, 6.78, 3.96, 8.1, 3.96, 'reveal_2_arrow');
  text(slide, '+5', 6.88, 3.12, 1.1, 0.6, 27, { color: C.plum, align: 'center', objectName: 'reveal_2_add' });
  grid(slide, 3, 3, 8.7, 2.45, 0.64, (r, c) => r === 2 || c === 2 ? C.newTile : C.tile, 'reveal_2_square_');
  text(slide, '3²', 8.7, 4.82, 1.99, 0.7, 29, { fontFace: 'Cambria Math', align: 'center', objectName: 'reveal_2_label' });
  text(slide, 'The next odd number completes the next square.', 0.98, 6.13, 11.3, 0.67, 26, { objectName: 'reveal_2_caption' });
  notes(slide, 'Start with the one-tile square. Click once to reveal the next square: the added L-shaped edge contains three tiles. Click again to reveal the three-by-three square, whose new edge contains five tiles. The colour convention is that teal is the previous square and purple is the newly added edge, so the earlier purple tiles become part of the old square in the next diagram. For a general natural number n, adding 2n+1 tiles to an n-by-n square gives an (n+1)-by-(n+1) square. This motivates the induction step n squared plus 2n plus 1 equals (n+1) squared, with the base case shown by the first tile. The three displayed cases are illustrations, not a complete universal proof. This is another candidate explanation design, not output extracted from an implemented Lean system. It demonstrates a second reusable visual operation: growing an object.');
}

{
  const slide = base('The AI chooses how to explain', 5);
  text(slide, 'One Lean proof', 1.0, 3.37, 3.5, 0.8, 30, { bold: true });
  arrow(slide, 4.4, 3.82, 6.65, 2.78, 'choice_top');
  arrow(slide, 4.4, 3.82, 6.65, 5.03, 'choice_bottom');
  box(slide, 7.0, 2.06, 5.25, 1.45, C.pale, 'objects_choice');
  text(slide, '“Show me the objects.”', 7.28, 2.37, 4.69, 0.8, 28, { color: C.teal, bold: true });
  box(slide, 7.0, 4.3, 5.25, 1.45, C.lavender, 'steps_choice');
  text(slide, '“Walk me through the steps.”', 7.28, 4.56, 4.69, 0.94, 27, { color: C.plum, bold: true });
  text(slide, 'You can ask for another view.', 1.0, 6.14, 11.2, 0.65, 27);
  notes(slide, 'This is where the generative system matters. It can choose an object-based explanation, a step-by-step explanation, a different example or a different level of detail. Human requests steer the composition. We propose giving it a small set of typed mathematical and visual building blocks. Lean supplies goals, hypotheses, types and source references; regex can help recognise patterns and suggest candidate pieces. Semantic validation checks references and scope, while expert review is still needed for explanation fidelity. We are proposing these checks, not claiming that our unbuilt system already guarantees them. Paperproof, LeanTutor and ProofWidgets are useful related systems. The creative contribution to study is user-directed composition of explanations, not the invention of proof visualisation.', ['lean', 'checking', 'paperproof', 'tutor', 'widgets']);
}

{
  const slide = base('Can people use the idea afterwards?', 6);
  text(slide, 'Explain one step.', 1.05, 2.75, 5.3, 0.9, 33, { bold: true, color: C.teal });
  text(slide, 'Solve a related problem.', 1.05, 4.2, 10.7, 0.9, 33, { bold: true });
  text(slide, 'Two Lean proofs to start. Tangible pieces later.', 1.05, 6.12, 11.15, 0.65, 25, { color: C.grey });
  notes(slide, 'The research question is whether these explanations improve demonstrated understanding and the ability to reuse a mathematical idea. Compare against a text explanation and a fixed structured view, using matched proofs and counterbalanced order. Ask people to explain why one step works and solve a related problem, with an expert scoring rubric. Assess mathematical faithfulness separately from preference or confidence, and observe how users revise explanations for an audience. Start by selecting and checking two small existing Lean proofs and implementing only their required blocks. The first interface is on screen; physical pieces can later share the same block meanings. Model choice, recruitment and sample size remain open. No prototype or study results exist yet. The slides and notes were prepared with Codex assistance.', ['mathlib', 'checking', 'creativity']);
}

pptx.writeFile({ fileName: path.join(__dirname, 'proof-explanation-proposal-clean.pptx') });
