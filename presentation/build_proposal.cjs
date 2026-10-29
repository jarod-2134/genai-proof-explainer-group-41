const pptxgen = require('pptxgenjs');
const path = require('node:path');

const pptx = new pptxgen();
pptx.layout = 'LAYOUT_WIDE';
pptx.title = 'Explaining Lean proofs';
pptx.author = 'GenAI project team';
pptx.subject = 'Adaptive representations, theory, diverse proof examples and research methods';
pptx.lang = 'en-GB';
pptx.theme = { headFontFace: 'Libron', bodyFontFace: 'Libron', lang: 'en-GB' };

const C = {
  bg: 'F7F7F3', shapeInk: 'F7F7F3',
  panel: 'EEF2F4', raised: 'E8EDF0', line: '6B8191', border: 'A8BAC6',
  white: '25343D', muted: '52636D', lean: '3D6273', model: '5F6375',
  ours: '4D6876', purple: 'EEF2F4', teal: 'EEF2F4', amber: 'EEF2F4',
};
const S = pptx.ShapeType;
const refs = {
  protegi: 'https://aclanthology.org/2023.emnlp-main.494/',
  textgrad: 'https://www.nature.com/articles/s41586-025-08661-4',
  gentner: 'https://groups.psych.northwestern.edu/gentner/papers/Gentner83.2b.pdf',
  deft: 'https://doi.org/10.1016/j.learninstruc.2006.03.001',
  sets: 'https://leanprover-community.github.io/mathlib4_docs/Mathlib/Order/BooleanAlgebra/Set.html#Set.compl_union',
  pigeon: 'https://leanprover-community.github.io/mathlib4_docs/Mathlib/Data/Fintype/Pigeonhole.html#Fintype.exists_ne_map_eq_of_card_lt',
  ivt: 'https://leanprover-community.github.io/mathlib4_docs/Mathlib/Topology/Order/IntermediateValue.html#intermediate_value_Icc',
  primes: 'https://leanprover-community.github.io/mathlib4_docs/Mathlib/Data/Nat/Prime/Infinite.html#Nat.exists_infinite_primes',
  factor: 'https://leanprover-community.github.io/mathlib4_docs/Mathlib/Data/Nat/Prime/Defs.html#Nat.exists_prime_and_dvd',
  info: 'https://lean-lang.org/doc/api/Lean/Elab/InfoTree/Types.html',
  check: 'https://lean-lang.org/doc/reference/latest/ValidatingProofs/',
};
const morphSlides = [];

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
  t(slide, title, 0.78, 0.67, 11.75, 1.0, 32);
  t(slide, Number.isInteger(n) ? String(n).padStart(2, '0') : String(n), 12.05, 6.95, 0.55, 0.3, 12, { color: C.muted, align: 'right' });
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
      `net_node_${c}_${r}`, C.shapeInk)));
}

function code(slide, text, x, y, w, h, size = 18) {
  rect(slide, x, y, w, h);
  t(slide, text, x + 0.22, y + 0.16, w - 0.44, h - 0.32, size,
    { fontFace: 'Consolas', valign: 'mid', lineSpacingMultiple: 1.14 });
}
function label(slide, text, x, y, w, colour = C.lean) {
  t(slide, text, x, y, w, 0.46, 20, { color: colour, bold: true });
}

const V={blue:'DDE8EF',sage:'E3ECDF',lavender:'E9E6EF',warm:'ECE5DC'};
function ring(slide,x,y,w,h,colour,fill=C.bg){
  slide.addShape(S.ellipse,{x,y,w,h,fill:{color:fill},line:{color:colour,width:1.5}});
}
function tree(slide,x,ground){
  ln(slide,x+.18,ground-.12,x+.18,ground-.62,C.muted,undefined,false,1.1);
  ring(slide,x-.06,ground-.9,.48,.56,C.lean,V.sage);
}
function person(slide,x,ground){
  dot(slide,x-.075,ground-.67,.15,C.ours);
  ln(slide,x,ground-.51,x,ground-.22,C.ours,undefined,false,1.6);
  ln(slide,x,ground-.42,x-.15,ground-.29,C.ours,undefined,false,1.4);
  ln(slide,x,ground-.42,x+.16,ground-.30,C.ours,undefined,false,1.4);
  ln(slide,x,ground-.22,x-.13,ground,C.ours,undefined,false,1.6);
  ln(slide,x,ground-.22,x+.14,ground,C.ours,undefined,false,1.6);
}
{
  const s=base('Idea','Make Lean proofs understandable',1);
  t(s,'AI chooses the explanation. The reader can reshape it.',.95,1.85,11.4,.57,25);
  outline(s,.95,2.62,5.15,.70);t(s,'Checked proof + learner goal',1.12,2.74,4.81,.43,21);
  ln(s,6.23,2.97,6.78,2.97,C.ours,undefined,true);
  t(s,'AI proposes a world + tools',7.02,2.72,5.39,.47,23,{color:C.ours});
  const xs=[.95,5.10,9.25], w=3.17;
  xs.forEach(x=>outline(s,x,3.68,w,2.61));
  label(s,'Sets → regions',1.14,3.86,2.78);
  rect(s,1.18,4.51,2.68,.95,V.blue,undefined,C.border);
  ring(s,1.58,4.59,.91,.76,C.lean);ring(s,2.24,4.59,.91,.76,C.model);
  dot(s,3.51,5.01,.08,C.ours);
  t(s,'Outside the union\n= outside both',1.15,5.54,2.79,.70,19);
  label(s,'Counting → objects',5.28,3.86,2.84,C.model);
  for(let i=0;i<5;i++){
    outline(s,5.40+i*.51,4.53,.43,.88);
    rect(s,5.49+i*.51,5.05,.24,.24,C.lean);
  }
  rect(s,5.49,4.70,.24,.24,C.model);
  t(s,'6 objects · 5 boxes\n→ a shared box',5.28,5.54,2.79,.70,19);
  label(s,'Continuous walk',9.43,3.86,2.83);
  const x0=9.49, y0=5.39, ww=2.28;
  ln(s,x0,4.47,x0,5.42,C.border);ln(s,x0,5.42,x0+ww,5.42,C.border);
  ln(s,x0,4.93,x0+ww,4.93,C.border,undefined,false,.7);
  const height=a=>y0-.12-.66*a-.12*Math.sin(2*Math.PI*a);
  for(let i=0;i<24;i++){const a=i/24,b=(i+1)/24;ln(s,x0+ww*a,height(a),x0+ww*b,height(b),C.lean,undefined,false,1.6);}
  person(s,x0+.51*ww,height(.51));
  t(s,'200 m',11.85,4.80,.50,.25,11,{color:C.muted});
  t(s,'No jumps → no\nskipped height',9.43,5.54,2.79,.70,19);
  note(s,'SPEAKING CUES · 0:00–0:50\n- Lean can verify correctness while the reader misses the idea.\n- A tool for students to create and explore explanations.\n- Input: a checked proof and learner goal. AI proposes a world.\n- Point to rings, capacity and walking: alternatives, not fixed labels.\n- The reader compares, questions and reshapes the explanation.\n\nQ&A / mathematical detail (not a reading script): These are proposal illustrations, not model outputs. Start with the gap: Lean can check a proof while its human reader still misses the key idea. Our aim is an authoring and exploration tool: supply an existing checked Lean proof and a learner goal, let AI propose an explanatory world, then compare, question and reshape it. Point to three possible worlds, not a proof-kind lookup table. De Morgan uses one fixed universe and inclusive union; outside the union means outside both sets. Six distinct objects assigned exactly once to five boxes force a shared box. A continuous real-valued height starting below 200 and ending above 200 must reach 200; it need not rise monotonically or cross only once. These drawings illustrate conditions and relationships, not universal proofs by themselves. Start with students and short proofs on screen. Tangible objects and advanced research proofs come later. One proof may have several suitable worlds; these three are not an exhaustive menu.', ['sets','pigeon','ivt','gentner','deft']);
}
{
  const s=base('Method and reasoning','Search for an explanation that fits',2);
  t(s,'Can an LLM find an optimal explanation?',.95,1.83,11.4,.58,25);
  const xx=[.95,5.10,9.25];
  xx.forEach(x=>outline(s,x,2.72,3.17,2.40));
  label(s,'Ground',1.15,2.92,2.77);
  t(s,'Proof context\n+ reader goal',1.15,3.55,2.78,.83,23);
  t(s,'Why reach 200 m?',1.15,4.51,2.78,.40,17,{color:C.muted});
  label(s,'Propose',5.30,2.92,2.77,C.model);
  network(s,5.68,3.62,1.72,.72,true);
  t(s,'World + mapping',5.30,4.51,2.77,.40,20,{color:C.model});
  label(s,'Compose',9.45,2.92,2.77);
  t(s,'Draw · narrate\ninspect · move',9.45,3.55,2.78,.83,22);
  t(s,'Math review',9.45,4.51,2.78,.40,19,{color:C.muted});
  ln(s,4.26,3.98,4.91,3.98,C.ours,undefined,true);
  ln(s,8.40,3.98,9.06,3.98,C.ours,undefined,true);
  ln(s,10.84,5.25,10.84,5.68,C.ours,undefined,false);
  ln(s,10.84,5.68,6.66,5.68,C.ours,undefined,false);
  ln(s,6.66,5.68,6.66,5.25,C.ours,undefined,true);
  t(s,'Test understanding → revise',.98,5.41,5.28,.65,22,{color:C.ours});
  note(s,'SPEAKING CUES · 0:50–1:50\n- Continuous height goes 100 → 300; why must it reach 200?\n- Proof context + reader question → AI world and mapping → scene tools.\n- If the reader asks Can I jump?, contrast a jump with continuity.\n- Test a new inference or transfer question, then revise the world.\n- Research question: can an LLM find an optimal explanation for this proof and reader? Define optimal using inference/transfer criteria.\n\nQ&A / method detail (not a reading script): Explain one concrete input: a continuous h:[0,1]→R with h(0)=100 and h(1)=300; the reader asks why 200 cannot be skipped. A Lean context adapter supplies the statement, assumptions and supported proof context. A pretrained model proposes a world and its mathematical mapping, then composes general scene tools. It can choose a park, thermostat, symbolic argument or another world. Our research question is whether an LLM can find an optimal explanation for a particular proof and reader. Define optimal using a fixed learner brief and inference/transfer criteria, subject to mathematical fidelity. The bounded prototype can identify its best assessed tested candidate; it cannot certify a global optimum over every possible explanation. Feedback is the proposed search mechanism: evidence of confusion gives a direction for revision, and AI generates and compares alternative worlds. If the reader assumes the walker may jump, revise the scene to contrast a jump with continuity, then ask a transfer question. Keep the better assessed mathematically acceptable draft and allow a completely different world. ProTeGi and TextGrad motivate textual-feedback search; they do not establish this teaching system. Representation proposals are discrete, so gradient descent is an intuition, not a literal numerical derivative or a convergence guarantee. Mathematical fidelity is an acceptance gate, not a score that can be traded against aesthetics. Source/schema checks do not certify arbitrary prose or metaphors; review those separately. Test inference and transfer rather than trusting model self-ratings or learner preference. No model integration or optimisation experiment has been implemented.', ['protegi','textgrad','info','check']);
}
{
  const s=base('Build plan and risks','Build small. Test understanding.',3);
  label(s,'Roadmap',.98,1.96,5.36);
  label(s,'Roadblock → response',7.00,1.96,5.36,C.model);
  const stages=[
    ['1. Ground','2 Lean proofs\nSource-linked context'],
    ['2. Build','Planner + SVG\nSave + replay'],
    ['3. Test','4 cases · 24 runs\nPilot: 12 readers']
  ];
  stages.forEach(([a,b],i)=>{
    const y=2.65+i*1.18;outline(s,.95,y,5.62,1.02);
    t(s,a,1.13,y+.18,1.55,.65,18,{bold:true,color:C.lean});
    t(s,b,2.98,y+.11,3.36,.81,20);
  });
  const risks=[
    ['Opaque proof context','Reviewed cache + explicit gaps'],
    ['Misleading world / tool gap','Math review; new world or tool'],
    ['Preference ≠ understanding','Inference + transfer vs text']
  ];
  risks.forEach(([a,b],i)=>{
    const y=2.65+i*1.18;label(s,a,7.00,y,5.29,C.model);
    t(s,b,7.00,y+.46,5.29,.46,18);
  });
  note(s,'SPEAKING CUES · 1:50–2:50\n- First two proofs and traceable context; then planner, SVG tools and replay.\n- Evaluation target: 4 cases, 24 runs; a 12-reader pilot against reviewed text.\n- Risks: opaque context, misleading worlds/tools, feedback that scores liking.\n- Respond with reviewed records, math checks/alternatives, inference and transfer.\n- Compare initial/revised drafts on a fixed rubric; the reader pilot tests complete explanations.\n- Leave 10 seconds for transitions and a clear finish. Sources are outside the talk.\n\nQ&A / study detail (not a reading script): The first gate is two pinned, locally built Lean proofs, starting with sets and finite counting, plus trustworthy context records. The code and tools are proposed, not already implemented. A owns proof context and mathematical review; B owns Python planning and React/TypeScript/SVG scenes; these are proposed roles, not assigned team names. Next connect the model, extensible tool calls and saved replay. Only after that gate expand to four proof families, including analysis and primes, for the evaluation stage. Technical target: four proofs×two reader briefs×three independent starts=24 search runs, retaining every draft, revision, failure and tool gap under a frozen budget. Compare initial and revised candidates using the same fixed expert rubric and held-out inference/transfer questions, distinct from feedback items. This assesses fidelity and explanatory task coverage, not observed human learning. Keep the text-versus-final-explanation learner pilot as a separate test of the complete system. The pilot targets 12 consenting learners, subject to recruitment: each sees four distinct proof tasks once, with two reviewed text explanations and two AI-selected explanations, counterbalanced by proof and order. Score assumptions, inference and transfer with blinded scoring and record prior knowledge. This compares complete explanations, not an isolated visual-medium effect. Main risks: missing or opaque Lean detail, mathematically misleading metaphors, inadequate tools and feedback that measures preference rather than understanding. Cache checked exports with manual annotations disclosed, reject unsupported claims, retain novel ideas as tool requests and use held-out tasks. If recruitment fails, report technical/expert evidence and leave learning effectiveness unanswered. No powered or universal learning claim is made. The roadmap orders work by dependencies rather than dates. Official course submission deadlines remain in the development guide; they are separate from these proposed implementation steps. For the three-minute talk stop after the study criterion: can the reader justify a step and transfer the idea?', ['info','check']);
}
{
  const s=base('Sources','Sources', 'S');
  const links=[['ProTeGi · textual gradients','protegi'],['TextGrad · feedback optimisation','textgrad'],['Gentner · structure mapping','gentner'],['Ainsworth · learner/task fit','deft'],['Lean · context + proof trust','info'],['De Morgan’s law','sets'],['Finite pigeonhole principle','pigeon'],['Intermediate value theorem','ivt']];
  links.forEach(([a,k],i)=>{const col=i<4?0:1,row=i%4;t(s,a,.98+col*6.10,2.05+row*.72,5.35,.51,20,{hyperlink:{url:refs[k]}});});
  t(s,'AI assistance includes artwork, proof examples, slide drafting, grammar and sentence structure.',.98,5.72,11.4,.66,15,{color:C.muted});
  note(s,'SOURCES SLIDE: outside the three main slides; do not spend the three-minute talk reading it. AI assisted with artwork and visual design, grammar and sentence structure, reviewing course material and literature, research planning, mathematical example drafting, slide drafting and presentation-generation code. The revised presentation also uses an independent panel of available LLMs for suggestions and review; panel judgements are editorial feedback, not scientific evidence or course approval. The project description(page 6) requires declaring Generative AI use across the research project, critically and in accordance with course instructions. Sources motivate the proposed approach or establish theorem correspondence. They do not validate the generated prose, illustrations or learning effects. This repository contains proposal material; no Lean exporter, model integration, application or learner study is claimed. Figures are native editable shapes. Libron is embedded and its licence retained. The extra source slide is labelledS to distinguish it from slides01–03. No submission is claimed.',Object.keys(refs));
}

pptx.writeFile({fileName:path.join(__dirname,'proof-explanation-studio-revised.pptx')});
require('node:fs').writeFileSync(path.join(__dirname,'animation-plan.json'),JSON.stringify({morphSlides,morphDuration:1.15,background:{color:C.bg,texture:'assets/charcoal-paper.png'}},null,2)+'\n');
