const pptxgen = require('pptxgenjs');
const path = require('node:path');

const pptx = new pptxgen();
pptx.layout = 'LAYOUT_WIDE';
pptx.title = 'Explaining Lean proofs';
pptx.author = 'GenAI project team';
pptx.subject = 'Research method, data contracts, experiments and implementation milestones';
pptx.lang = 'en-GB';
pptx.theme = { headFontFace: 'Libron', bodyFontFace: 'Libron', lang: 'en-GB' };

const C = {
  bg: '26333D', bgEnd: '2C3641', grid: '38454F',
  panel: '303F4B', raised: '364653', line: '71838F', border: '596D7D',
  white: 'E7ECEF', muted: 'B4C0C9', lean: '9FB5C4', model: 'C0CBD4',
  ours: 'B3C4D0', purple: '303F4B', teal: '303F4B', amber: '303F4B',
};
const S = pptx.ShapeType;
const refs = {
  nat: 'https://github.com/leanprover/lean4/blob/v4.24.0/src/Init/Data/Nat/Basic.lean',
  lists: 'https://github.com/leanprover/lean4/blob/v4.24.0/src/Init/Data/List/Lemmas.lean',
  info: 'https://lean-lang.org/doc/api/Lean/Elab/InfoTree/Types.html',
  tactics: 'https://github.com/leanprover/lean4/blob/v4.24.0/src/Init/Tactics.lean',
  lean: 'https://lean-lang.org/doc/reference/latest/Elaboration-and-Compilation/',
  check: 'https://lean-lang.org/doc/reference/latest/ValidatingProofs/',
  paper: 'https://github.com/Paper-Proof/paperproof',
  tutor: 'https://arxiv.org/abs/2506.08321',
  widgets: 'https://github.com/leanprover-community/ProofWidgets4',
  mathlib: 'https://github.com/leanprover-community/mathlib4',
  creativity: 'https://doi.org/10.1145/1323688.1323689',
};
const morphSlides = [9];

function t(slide, value, x, y, w, h, size = 24, extra = {}) {
  slide.addText(value, { x, y, w, h, fontFace: 'Libron', fontSize: size,
    color: C.white, margin: 0, valign: 'mid', lineSpacingMultiple: 1.06,
    paraSpaceAfter: 0, ...extra });
}
function rect(slide, x, y, w, h, fill = C.panel, name, border) {
  slide.addShape(S.rect, { x, y, w, h, objectName: name,
    fill: { color: fill }, line: { color: border ?? (fill === C.panel ? C.border : fill), width: 0.8 } });
}
function outline(slide, x, y, w, h, name, rounded = false) {
  slide.addShape(rounded ? S.roundRect : S.rect, { x, y, w, h, objectName: name,
    fill: { color: C.panel, transparency: 100 }, line: { color: C.border, width: 0.8 } });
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
  for (let i = 0; i < 14; i++) {
    const x = 9.15 + i * 0.32;
    ln(slide, x, 0, x, (x - 9.0) * 0.56, C.grid, `!!paper_vertical_${i}`, false, 0.35);
  }
  for (let i = 1; i < 8; i++) {
    const y = i * 0.32;
    ln(slide, 9.0 + y / 0.56, y, 13.333, y, C.grid, `!!paper_horizontal_${i}`, false, 0.35);
  }
  t(slide, title, 0.78, 0.67, 11.75, 1.0, 32);
  t(slide, section.replace(' · ', ' / '), 0.8, 6.97, 10.5, 0.29, 11, { color: C.muted });
  t(slide, String(n).padStart(2, '0'), 12.05, 6.95, 0.55, 0.3, 12, { color: C.muted, align: 'right' });
  return slide;
}
function note(slide, content, keys = []) {
  slide.addNotes(content + '\n\nSources\n' + keys.map(k => refs[k]).join('\n'));
}
function network(slide, x, y, w, h, small = false) {
  const d = small ? 0.22 : 0.33;
  const points = Array.from({ length: 4 }, (_, col) =>
    Array.from({ length: 4 }, (_, row) => ({ x: x + col * w / 3, y: y + row * h / 3 })));
  points.slice(0, 3).forEach((layer, c) => layer.forEach((a, r) => {
    points[c + 1].forEach((b, q) => {
      const highlight = r === q;
      ln(slide, a.x + d / 2, a.y + d / 2, b.x + d / 2, b.y + d / 2,
        C.line, `net_edge_${c}_${r}_${q}`, false, highlight ? 1.0 : 0.55);
    });
  }));
  points.forEach((layer, c) => layer.forEach((p, r) =>
    dot(slide, p.x, p.y, d, c === 0 ? C.lean : c === 3 ? C.ours : C.model,
      `net_node_${c}_${r}`, C.bg)));
}

function code(slide, text, x, y, w, h, size = 18) {
  rect(slide, x, y, w, h);
  t(slide, text, x + 0.22, y + 0.16, w - 0.44, h - 0.32, size,
    { fontFace: 'Consolas', valign: 'mid', lineSpacingMultiple: 1.14 });
}
function label(slide, text, x, y, w, colour = C.lean) {
  t(slide, text, x, y, w, 0.46, 20, { color: colour, bold: true });
}
function caption(slide, text) {
  t(slide, text, 0.87, 6.25, 11.65, 0.60, 16, { color: C.muted });
}
{
  const s = base('Research questions', 'Explaining existing Lean proofs', 1);
  outline(s, 0.77, 1.94, 11.78, 1.88);
  outline(s, 0.77, 3.96, 11.78, 1.88);
  label(s, 'RQ1 · Grounding', 0.9, 2.08, 11.4);
  t(s, 'Does adding structured proof context reduce\nunsupported generated explanations?', 0.9, 2.63, 11.4, 1.1, 29);
  label(s, 'RQ2 · Interaction', 0.9, 4.04, 11.4, C.model);
  t(s, 'Does interacting with the same explanation\nhelp readers reconstruct a proof step?', 0.9, 4.59, 11.4, 1.1, 29);
  caption(s, 'Proposal: one pretrained model, a finite block catalogue and two separate experiments.');
  note(s, 'These are research questions, not claimed results. Experiment one changes the proof context supplied to the same model. Experiment two changes the interaction available for the same expert-reviewed explanatory content. This separates improved grounding from the contribution of interaction. The repository currently contains research documents and this presentation; no Lean exporter, application, model experiment or participant study has been implemented. No model training is proposed.');
}
{
  const s = base('Input corpus', 'Start with two named proof selections', 2);
  label(s, 'Nat.left_distrib', 0.92, 2.04, 5.5);
  code(s, 'n * (m + k)\n  = n * m + n * k', 0.9, 2.66, 5.55, 1.23, 23);
  t(s, 'Induction and local scope.\nRewrites and automation.', 0.94, 4.22, 5.4, 1.2, 23);
  label(s, 'List.reverse_reverse', 6.94, 2.04, 5.45, C.model);
  code(s, 'xs.reverse.reverse = xs', 6.87, 2.66, 5.55, 1.23, 21);
  t(s, 'Unfold a definition.\nRewrite with a helper lemma.', 6.94, 4.22, 5.4, 1.2, 23);
  caption(s, 'Candidate source: Lean core v4.24.0. Local builds, axiom review and trace export are week-one gates.');
  note(s, 'The declarations were located in the official Lean core v4.24.0 sources. Nat.left_distrib is proved by induction on its first natural-number argument. List.reverse_reverse unfolds reverse, uses a reverseAux helper theorem, then closes by reflexivity; do not present it as a recovered structural-induction proof. The version is a proposed reproducible starting point, not the latest-version claim. Neither declaration has been checked locally for this project. Week one pins the exact source commit/toolchain, preserves source attribution and licences, builds each selection, records axiom dependencies and confirms usable metadata. Reject admitted gaps. Later candidate corpus additions are Nat.right_distrib, Nat.mul_assoc, List.reverse_append and List.append_assoc, subject to build, difficulty and export coverage checks. Freeze six usable proofs before experiments, rather than silently replacing failed cases.', ['nat', 'lists', 'check']);
}
{
  const s = base('Extraction', 'Export goals together with their local context', 3);
  code(s, 'Lean elaboration\n  InfoTree / TacticInfo\n\n  goalsBefore + mctxBefore\n  goalsAfter  + mctxAfter\n  syntax + source position', 0.9, 2.12, 5.58, 3.65, 19);
  code(s, '{\n  "eventId": "e2",\n  "scopeId": "succ-case",\n  "before": ["g2"],\n  "after": ["g3"],\n  "sourceSpan": [120, 148]\n}', 6.85, 2.12, 5.57, 3.65, 19);
  caption(s, 'Illustrative export fragment. Expression, hypothesis and scope maps resolve these IDs; this is not a captured trace.');
  note(s, 'Lean TacticInfo stores goal IDs and metavariable contexts before and after tactic execution. Syntax relates the event to the source. The proposed exporter traverses completed elaboration information and resolves each goal using the matching saved context; printing an ID without that context is insufficient. ProofRecord also stores the source hash, declaration, toolchain, expression types/binders, local hypotheses, scope parents and verification evidence. The shown IDs and source offsets are hand-authored interface examples, not extracted data. Retain opaque automation as one event when its internal substeps are unavailable; a generated expansion must be checked separately. Gate: every exported event can be inspected against a source span, before/after goals and active assumptions.', ['info', 'lean']);
}
{
  const s = base('Regex routing', 'Regex routes labels to candidate blocks', 4);
  outline(s, 7.62, 2.35, 4.82, 3.44);
  label(s, 'Exported label', 0.93, 2.04, 4.3);
  code(s, 'Lean.Parser.Tactic.rwSeq', 0.9, 2.66, 5.85, 0.91, 20);
  label(s, 'Candidate rule', 0.93, 3.96, 4.3);
  code(s, String.raw`(?:^|\.)rwSeq$`, 0.9, 4.56, 5.85, 0.91, 23);
  ln(s, 6.97, 3.12, 7.55, 3.12, C.ours, undefined, true);
  label(s, 'Candidate: rewrite view', 7.82, 2.64, 4.57, C.ours);
  t(s, 'Resolve before/after expressions.\nCheck the active scope.\nKeep the event source link.', 7.82, 3.35, 4.5, 1.97, 23);
  caption(s, 'Unknown or macro-expanded labels fall back to a generic proof-state view. Never infer a theorem from a keyword.');
  note(s, 'This anchored regex matches a syntax-kind suffix, not Lean mathematical syntax. The rwSeq macro name is present in the pinned Init/Tactics source. Actual labels and macro expansion behaviour must be observed in the exporter spike; a version change can break a routing rule. Regex only supplies a candidate view. In the complete pipeline, typed expressions, scope and source events determine whether that view can be used. A match does not identify which equality was applied or certify a caption. Unknown labels, opaque automation and missing metadata remain a generic proof-state view. Store routing decisions so regex coverage and errors can be reported rather than hidden.', ['tactics', 'info']);
}
{
  const s = base('Block catalogue', 'Three initial block types, with explicit limits', 5);
  const rows = [
    ['Expression tile', 'A typed expression ID', 'Move / inspect', 'Expression and type stay fixed'],
    ['Assumption region', 'A scope + hypothesis IDs', 'Open / inspect', 'No use outside its scope'],
    ['Nat grid instance', 'Natural-number parameters', 'Move group / inspect', 'Tile count and labels stay fixed'],
  ];
  const xs = [0.93, 3.83, 7.17, 9.7], ws = [2.62, 3.07, 2.25, 2.72];
  ['Block', 'Grounding', 'Actions', 'Invariant'].forEach((v,i)=>label(s,v,xs[i],2.01,ws[i],C.muted));
  rows.forEach((row,i)=>{
    const y=2.76+i*1.04;
    rect(s,0.88,y-0.06,11.6,0.94);
    row.forEach((v,j)=>t(s,v,xs[j],y,ws[j],0.8,20,{color:j===0?C.lean:C.white}));
  });
  [3.61, 6.97, 9.49].forEach(x=>ln(s,x,2.70,x,5.72,C.border,undefined,false,0.5));
  caption(s, 'Dragging changes layout. A new mathematical transformation requires a supported, justified proof event.');
  note(s, 'BlockSpec stores kind, typed input slots, preconditions, renderer, allowed actions and semantic invariant. These three types support inspecting source expressions, understanding scope and a bounded numeric illustration. A grid represents a natural-number instance and can have an empty region when a parameter is zero. It is not a universal proof and not a representation of negative dimensions. Do not implement a general branch editor or arbitrary generated code. The initial list-reversal selection may use expression tiles and the source-event view rather than invent a list-specific animation. Add a new block kind only after an input proof and a validation rule justify it.');
}
{
  const s = base('Generation', 'Model input and output', 6);
  rect(s,0.9,2.18,3.7,3.5);
  label(s,'Input package',1.12,2.42,3.28);
  t(s,'Lean source + ID index\nProofRecord\nBlockSpec catalogue\nAudience request',1.12,3.07,3.25,2.08,22);
  network(s,5.23,3.18,2.2,1.38,true);
  t(s,'One fixed model',4.82,4.95,3.12,0.56,21,{color:C.model,align:'center'});
  ln(s,4.72,3.85,5.02,3.85,C.ours,undefined,true);
  ln(s,7.82,3.85,8.15,3.85,C.ours,undefined,true);
  rect(s,8.38,2.18,4.02,3.5);
  label(s,'ScenePlan JSON',8.6,2.42,3.58,C.ours);
  t(s,'Choose supported views.\nGroup source events.\nWrite linked captions.\nSet layout and pacing.',8.6,3.07,3.54,2.08,22);
  caption(s,'Python validates the response; React/SVG renders accepted data. The model never supplies executable UI code.');
  note(s, 'The network is a static conceptual diagram, not a literal transformer architecture. Proposed stack: Lean exporter; Python/FastAPI orchestration and Pydantic contracts; React/TypeScript/SVG renderer. Keep local JSON files rather than add a database. The catalogue fixes block meanings and permitted actions. The model can compose supported views, choose grouping/detail and write captions; a learner can request another explanation. Use a single configured pretrained model through a provider adapter. Freeze and log its exact identifier, prompt, exposed settings, timeout and output budget. One initial generation and at most one repair; acceptance belongs to the backend validator. No components here are implemented.');
}
{
  const s = base('Scene contract', 'A scene refers to source IDs and labels its examples', 7);
  outline(s, 7.27, 1.94, 5.15, 4.19);
  const node={id:'grid-1',kind:'nat-grid',scopeId:'root',eventId:'e-distrib',illustration:{n:3,m:4,k:3},allowedActions:['moveGroup','inspect']};
  code(s,'{\n'+Object.entries(node).map(([key,value])=>'  '+JSON.stringify(key)+': '+JSON.stringify(value)).join(',\n')+'\n}',0.9,2.03,6.13,4.09,18);
  label(s,'On screen',7.5,2.1,4.72,C.ours);
  t(s,'21 tiles, arranged as 3 × 7.\nTwo groups: 12 and 9.\nInspect opens the source event.',7.5,2.87,4.75,1.97,24);
  t(s,'Provenance:\nillustrative numeric instance',7.5,5.03,4.75,0.91,21,{color:C.lean});
  caption(s,'Node fragment only: the full plan also carries proofHash, schema/catalogue versions and linked captions.');
  note(s, 'The hand-authored fragment illustrates a proposed catalogue node; the IDs do not resolve to an existing export. A complete ScenePlan must bind every reference to an immutable ProofRecord and catalogue. Its captions distinguish source explanation, illustrative example and separately checked expansion. For the grid, verify natural-number parameters, tile count, group totals, label values and permitted layout operations. The right-hand display is the intended renderer result, not a generated output. The next two slides animate this renderer fixture only. The actual Nat.left_distrib proof uses induction; a rectangle partition is supplementary intuition, not a recovered transcript of that proof.');
}
function gridFixture(separated) {
  const s=base('Renderer fixture · illustrative instance',separated?'Move the groups; preserve all 21 tiles':'Render the accepted 3 × (4 + 3) instance',separated?9:8);
  outline(s, 0.87, 2.95, 11.55, 3.17, '!!fixture_frame');
  t(s,'Universal source statement: n × (m + k) = n × m + n × k',0.9,1.95,11.5,0.7,25,{fontFace:'Cambria Math',color:C.lean});
  const size=.58,gap=.045;
  for(let r=0;r<3;r++)for(let c=0;c<7;c++){
    const x=separated?(c<4?2.13+c*(size+gap):5.62+(c-4)*(size+gap)):3.65+c*(size+gap);
    rect(s,x,3.23+r*(size+gap),size,size,separated&&c>=4?C.model:C.lean,`!!rect_${r}_${c}`);
  }
  if(!separated)t(s,'3 × 7 = 21',3.65,5.42,4.35,.65,28,{fontFace:'Cambria Math',align:'center'});
  else{
    t(s,'12',2.13,5.42,2.46,.65,28,{align:'center'});
    t(s,'+',4.92,3.85,.5,.6,28,{align:'center'});
    t(s,'9',5.62,5.42,1.84,.65,28,{align:'center'});
    t(s,'12 + 9 = 21',8.43,3.55,3.8,1.0,28,{fontFace:'Cambria Math'});
  }
  caption(s,'Numeric illustration, not a universal proof. Moving groups changes layout; the source derivation remains induction.');
  note(s,'This is a manually designed renderer fixture for the numeric parameters n=3, m=4 and k=3. Morph into slide 9 preserves the identities of all twenty-one tiles. The count and labels must remain invariant during layout moves. An instance alone does not establish the universal statement. The production renderer must explicitly support zero rows or columns and disclose when a visual is supplementary intuition. These are presentation shapes, not outputs from an implemented app.', ['nat']);
}
gridFixture(false);gridFixture(true);
{
  const s=base('Validation','Validate structure; review prose separately',10);
  const cases=[
    ['Unknown source ID','expressionId = "missing"','Reject before rendering'],
    ['Leaked assumption','succ-case hypothesis used in zero-case','Reject scope mismatch'],
    ['Invalid grid','Negative size / changed tile count','Reject catalogue invariant'],
    ['Unsupported caption','"This example proves every case"','Expert review: not certified by JSON'],
  ];
  cases.forEach(([a,b,c],i)=>{
    const y=2.05+i*1.01;
    rect(s,0.82,y-0.10,11.7,0.96);
    label(s,a,.94,y,3.24,i===3?C.ours:C.lean);
    t(s,b,4.29,y,4.39,.77,20);
    t(s,c,9.03,y,3.28,.77,20,{color:C.ours});
  });
  caption(s,'At most one repair with explicit error codes. Log failures; disclose cached fallback rather than counting it as success.');
  note(s,'The validator checks schema/version, source hash, unique IDs, reference existence, type/domain compatibility, branch scope and permitted actions. Example errors are UNKNOWN_REF, SCOPE_MISMATCH and BLOCK_INVARIANT, with JSON paths and source IDs. Re-run the validator on repaired output. Rejected plans cannot reach the renderer. Structural acceptance cannot certify unrestricted prose, analogies, pedagogical omissions or a newly invented intermediate theorem. Such content needs expert review, or a separate Lean check where a formal claim can be represented. Save all raw attempts and distinguish initial rejection, repaired acceptance and disclosed fallback.');
}
{
  const s=base('Experiment 1 · technical','Test whether structured context improves grounding',11);
  outline(s,0.8,1.94,5.76,2.04);
  outline(s,6.8,1.94,5.76,2.04);
  label(s,'A · Source prompt',.94,2.08,5.46);
  t(s,'Source + all reference IDs\n+ catalogue + fixed request',.94,2.7,5.42,1.18,24);
  label(s,'B · Structured prompt',6.96,2.08,5.46,C.model);
  t(s,'The same input, plus typed goals,\nlocal scopes and source events',6.96,2.7,5.42,1.18,24);
  rect(s,.9,4.25,11.5,1.65);
  t(s,'6 frozen proofs × 2 conditions × 3 runs = 36 raw plans',1.15,4.43,11.0,.62,27,{bold:true});
  t(s,'Report acceptance /18 per condition, expert errors, latency and usage.',1.15,5.14,11.0,.51,20);
  caption(s,'Same model/version, catalogue, request and output/repair budgets. Score malformed outputs as failures.');
  note(s,'This experiment tests added structured context rather than visual learning. Both conditions receive the same source, a minimal source-linked index of every expression, scope and event ID required by the output schema, the schema itself, block catalogue, audience request and output budget. Both can form all required references without guessing identifiers. The shared index identifies source anchors but omits inferred type information, scope relationships and event context. B additionally receives typed goals, local hypotheses, scope relationships and supported event context. The extra structure is the intended intervention; log token usage and latency rather than claim equal input length. Freeze six buildable proofs and one request before testing; run each condition independently three times per proof for 18 raw outputs per condition. Review every raw output; malformed/missing output is failure, not an exclusion. Report first-pass acceptance /18, expert unsupported claims per output, and repaired acceptance /18 separately. Record failure category and regex/view coverage by proof. Pair results by proof, show individual observations and avoid population-level claims from six proofs. Have a second reviewer score a subset and record disagreements.');
}
{
  const s=base('Experiment 2 · learner pilot','Test interaction with the same content',12);
  outline(s,0.8,1.91,5.76,1.94);
  outline(s,6.8,1.91,5.76,1.94);
  outline(s,0.8,3.99,11.76,2.17);
  label(s,'Static condition',.94,2.03,5.43);
  t(s,'Expert-reviewed scene, captions,\nsteps and source notes.',.94,2.65,5.43,1.02,24);
  label(s,'Interactive condition',6.96,2.03,5.43,C.model);
  t(s,'The same content, with inspect,\nstep and move controls.',6.96,2.65,5.43,1.02,24);
  t(s,'Target: 12 consenting students · 4 distinct proofs each\n2 static + 2 interactive; counterbalance proofs and order.',.96,4.15,11.4,1.04,24);
  t(s,'Rubric 0–6: domain/assumptions, step justification, transfer (0–2 each).',.96,5.44,11.3,.65,23,{color:C.lean});
  caption(s,'Recruitment is pending. This is a pilot: report paired scores and limitations; preference is a separate measure.');
  note(s,'Freeze four distinct human-study proofs selected from the technical corpus and review their difficulty in a small procedure trial before the measured pilot. Target twelve consenting students with basic proof/induction knowledge; collect prior Lean and proof experience. Each participant sees each proof once, two in each condition. Counterbalance the proof-to-condition mapping and task order across participants; avoid explaining the same theorem in both conditions to one learner. Both versions contain the same mathematical content, captions, event links and source notes; only access/navigation and supported manipulation differ. Use a fixed time budget per proof, target a 30–40 minute session including briefing, and record actual time. For each proof, score domain/assumptions, justification of a selected inference and one related transfer question, each 0–2 using frozen answer anchors. Example scope task: explain why the successor branch may use its induction hypothesis and why the zero branch may not. Target 48 proof responses if all twelve complete. Score anonymised answers without condition labels; second-score a subset. Report actual recruitment, paired participant scores, proof-level results and missing data. With this small pilot, do not claim general learning gains.');
}
{
  const s=base('Implementation plan · weeks 1–3','Build the data boundary before connecting generation',13);
  label(s,'Week / owner',.94,2.0,2.18,C.muted);
  label(s,'Artifact to deliver',3.25,2.0,4.3,C.muted);
  label(s,'Acceptance check',8.03,2.0,4.25,C.muted);
  const rows=[
    ['25 Oct–1 Nov\nA: formal source','lean/ + schema v1 + corpus/\n2 source builds + 2 records','Review source links, scopes\nand before/after goals'],
    ['2–8 Nov\nA: checks · B: UI','validator.py + SVG fixtures\n2 hand-authored scenes','Wrong ID, type, scope and count\nare rejected before rendering'],
    ['9–15 Nov\nB: planner','backend/planner.py + runs/\nGeneration + repair + run log','2 accepted scenes render;\nsaved scenes replay offline'],
  ];
  rows.forEach((r,i)=>{const y=2.63+i*1.22;rect(s,.88,y-.08,11.6,1.14);t(s,r[0],.96,y,2.07,1.06,18,{color:C.lean});t(s,r[1],3.25,y,4.45,1.06,19);t(s,r[2],8.03,y,4.18,1.06,19);});
  [3.1,7.82].forEach(x=>ln(s,x,2.55,x,6.13,C.border,undefined,false,0.5));
  caption(s,'Proposed ownership: A = formal export/contracts/validation; B = model orchestration/rendering. Both review mathematics.');
  note(s,'These are proposed responsibilities, not assigned team members. Freeze ProofRecord, BlockSpec and ScenePlan before parallel work. The exact module paths are planned, not existing software. A owns lean/, corpus/, schemas/ and backend/validator.py; B owns backend/planner.py and frontend/. Review the contract together. Week-one gate determines whether live extraction is feasible. The source span and metadata review must identify manually annotated fields. Week two uses fixtures rather than API calls so model access cannot block the renderer or validator. Week three logs every attempt, enforces one-repair limits and proves offline replay. Every acceptance check requires an actual artifact before claiming completion.');
}
{
  const s=base('Research plan · weeks 4–6','Freeze the corpus and tasks before collecting results',14);
  label(s,'Week / owner',.94,2.0,2.18,C.muted);
  label(s,'Artifact to deliver',3.25,2.0,4.3,C.muted);
  label(s,'Acceptance check',8.03,2.0,4.25,C.muted);
  const rows=[
    ['16–22 Nov\nA + B','6 proofs + 4 pilot tasks\nPrompt/rubric/settings frozen','Corpus builds; domain/scope\nand boundary cases reviewed'],
    ['23–29 Nov\nA + B','36 raw plans + expert ratings\nPilot with actual recruitment','Record failures and actual n;\nscore blind to condition'],
    ['30 Nov–7 Dec\nA + B','Results, demo slides and replay\nHashed artifacts + startup guide','Second member replays demo\nwith no live API call'],
  ];
  rows.forEach((r,i)=>{const y=2.63+i*1.22;rect(s,.88,y-.08,11.6,1.14);t(s,r[0],.96,y,2.07,1.06,18,{color:C.lean});t(s,r[1],3.25,y,4.45,1.06,19);t(s,r[2],8.03,y,4.18,1.06,19);});
  [3.1,7.82].forEach(x=>ln(s,x,2.55,x,6.13,C.border,undefined,false,0.5));
  caption(s,'8–23 December: analyse, write and reproduce the report; final course deadline 23 December, 23:59.');
  note(s,'Dates are planning allocations based on the supplied course documents, not verified portal entries. Proposal slides are due 26 October and proposal presentations are on 28/30 October. By the end of week four, freeze the six technical proofs, four human tasks, prompt templates, error rubric and model settings. Do not choose convenient examples after seeing results. Week five runs the 36 raw plans, separately logged repair attempts and the consenting pilot if recruitment permits. Store source/export hashes, catalogue/schema versions, prompt, model identifier/settings, raw output, validation errors, timings, usage, accepted scenes and anonymised task scores. Do not store credentials or participant identifiers in public research artifacts. Week six freezes the demo for slides due 7 December and presentations on 9/11 December. Use 8–22 December for analysis/report/reproducibility and reserve 23 December for checks before 23:59. No new features in this buffer.');
}
{
  const s=base('Predefined scope decisions','Predefined responses to failed gates',15);
  const rows=[
    ['No usable export by 1 Nov','Use reviewed cached records.\nMark manual annotations.'],
    ['A plan fails after one repair','Use a disclosed cached scene.\nCount generation as failed.'],
    ['Learner recruitment is insufficient','Report technical results only.\nRQ2 remains unanswered.'],
  ];
  rows.forEach(([a,b],i)=>{
    const y=2.17+i*1.32;
    outline(s,.82,y-.11,5.46,1.16);
    outline(s,6.99,y-.11,5.5,1.16,undefined,true);
    t(s,a,.95,y,5.1,.93,24,{bold:true});
    ln(s,6.34,y+.43,6.86,y+.43,C.ours,undefined,true);
    s.addShape(S.diamond,{x:6.51,y:y+.34,w:.18,h:.18,
      fill:{color:C.bg},line:{color:C.ours,width:.7}});
    t(s,b,7.12,y,5.25,.98,22,{color:C.ours});
  });
  caption(s,'Prototype scope: existing proofs, screen objects and saved runs. Tangible pieces and advanced AI proofs come later.');
  note(s,'A cached or manually annotated record must still be tied to a locally checked pinned source and reviewed; manual annotation is not proof of automatic export. Cached fallback scenes are useful for demonstration but cannot count as successful model outputs. If the six-proof corpus or participant target cannot be met, report the actual sample and revise the scope claim rather than silently substitute after seeing outcomes. Mathematical ambiguity and unknown scope are unsupported, not guessed. Tangible hardware, a general Lean parser, model training and advanced research-proof coverage are excluded from the first implementation.');
}
{
  const s=base('References and status','Technical sources and what is implemented',16);
  outline(s,.82,1.84,5.73,3.47);
  outline(s,6.84,1.84,5.58,3.47);
  const links=[['Lean TacticInfo / saved contexts','info'],['Lean processing pipeline','lean'],['Proof checking and trust','check'],['Nat source · v4.24.0','nat'],['List source · v4.24.0','lists'],['Tactic macro source · v4.24.0','tactics'],['Paperproof · existing proof views','paper']];
  links.forEach(([name,key],i)=>{const x=i<4?.96:7.0,y=2.02+(i%4)*.83;t(s,name,x,y,5.25,.62,21,{hyperlink:{url:refs[key]}});});
  t(s,'Current repository: proposal, diagrams and development guide.\nExporter, model integration, renderer and experiments are planned.',.96,5.38,11.4,.82,21,{color:C.ours});
  caption(s,'Prepared with Codex assistance. Interface fragments and renderer fixtures are illustrative, not experimental results.');
  note(s,'Links point to primary technical documentation and official source files, plus Paperproof as existing visualisation context. Source declarations were located, but the local Lean builds/export feasibility gate has not been completed. This presentation and its diagrams were prepared with Codex assistance. All data snippets are illustrative interface fixtures and all numerical sample sizes are proposed study designs. Libron is embedded and its licence is retained in the source assets. No implementation, user-study result or submission is claimed.', ['info','lean','check','nat','lists','tactics','paper']);
}
pptx.writeFile({fileName:path.join(__dirname,'proof-explanation-studio-revised.pptx')});
require('node:fs').writeFileSync(path.join(__dirname,'animation-plan.json'),
  JSON.stringify({morphSlides,morphDuration:1.15,background:{from:C.bg,to:C.bgEnd}},null,2)+'\n');
