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
const morphSlides = [11];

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
  const s=base('Research aim','AI chooses representations for Lean proofs',1);
  t(s,'Given a Lean proof and a learner, generate an explanation\nwhose world, objects and interaction fit the reasoning.',.92,2.0,11.4,1.12,28);
  const names=['Rings and regions','Objects and capacity','A walk through a park'];
  names.forEach((v,i)=>{const x=.94+i*4.12;outline(s,x,3.60,3.77,1.72);label(s,v,x+.18,4.60,3.43,i===1?C.model:C.lean);});
  ring(s,1.70,3.90,.70,.55,C.lean);ring(s,2.14,3.90,.70,.55,C.model);
  [0,1,2].forEach(i=>rect(s,5.84+i*.45,3.95,.31,.31,C.lean));
  ln(s,9.63,4.47,11.34,4.18,C.ours,undefined,false,2);person(s,10.35,4.35);
  note(s,'The research aim is adaptive representation choice, not a universal diagram template. The AI chooses how to explain an existing checked proof for a particular reader. Mathematical source information and general-purpose tools support that search. The same proof may support several useful representations. These examples are hand-authored candidate explanations, not outputs from an implemented system. We have not established that a model finds an optimal representation.');
}
{
  const s=base('Theory · analogy','Map reasoning relationships into a new world',2);
  label(s,'Mathematical relationship',.95,2.06,5.25);
  label(s,'Explanatory relationship',7.0,2.06,5.35,C.model);
  const pairs=[['Membership and exclusion','Inside and outside rings'],['A finite capacity bound','Objects competing for boxes'],['Continuity along a parameter','A walk with no teleportation']];
  pairs.forEach(([a,b],i)=>{const y=2.83+i*.92;t(s,a,.98,y,5.16,.65,24);ln(s,6.21,y+.30,6.78,y+.30,C.ours,undefined,true);t(s,b,7.0,y,5.35,.65,24,{color:C.ours});});
  note(s,'Gentner (1983) characterises explanatory analogy through relations carried between domains rather than overall similarity of appearances. We use that theory to record what relation a generated metaphor should preserve. It does not establish that rings, boxes or walkers are effective teaching tools. Inspect whether the central inference survives and where the analogy stops. An alternative proof argument can be useful, but an added derivation needs its own justification rather than being attributed to the source author.', ['gentner']);
}
{
  const s=base('Theory · learner and task','Fit the representation to the reader’s task',3);
  const rows=[['Design','What must the reader compare, track or manipulate?'],['Function','Which hidden relation should become easier to see?'],['Task','Can the reader justify a step or handle a changed case?']];
  rows.forEach(([a,b],i)=>{const y=2.04+i*1.04;rect(s,.9,y,11.5,.91);label(s,a,1.09,y+.2,2.12);t(s,b,3.23,y+.10,8.92,.71,24);});
  t(s,'Choose R to improve understanding for proof P and learner L.',.98,5.45,11.2,.58,25,{color:C.ours});
  note(s,'Ainsworth (2006) organises learning with multiple representations around design, functions and learner tasks; benefits are not automatic. Our proposed application asks a model to choose and revise a representation using proof content, reader background and the intended inference. R is a candidate representation, P the proof and L the learner context. Actual understanding must be measured through tasks. Model self-confidence is a possible selection heuristic, not evidence of learning.', ['deft']);
}
{
  const s=base('Creative freedom','Mathematical meaning and explanatory freedom',4);
  outline(s,.86,2.04,5.64,3.65);outline(s,6.8,2.04,5.64,3.65);
  label(s,'Meaning to preserve',1.10,2.35,5.1);
  t(s,'The theorem and assumptions\nValid mathematical inferences\nWhere an analogy is limited\nSource links or checked expansions',1.1,3.13,5.04,2.1,23);
  label(s,'Choices for the AI',7.05,2.35,5.1,C.model);
  t(s,'Objects, world and metaphor\nStory, dialogue or diagram\nGrouping, pacing and interaction\nAlternative explanations',7.05,3.13,5.04,2.1,23);
  note(s,'A semantic source anchor should not prescribe a visual form. The model can propose rings, blocks, a park, symbolic calculation, dialogue or another suitable world. General drawing, grouping, paths, text, media and interaction operations realise supported proposals. A proposal can request a missing capability and be retained for extension rather than forced into an unsuitable template. Regex/output syntax supports inspection, not metaphor choice or a guarantee of fidelity. An alternative mathematical argument needs independent checking.');
}

{
  const s=base('Theory · textual optimisation','Use feedback as a textual gradient',5);
  outline(s,.90,2.03,5.63,3.95);outline(s,6.80,2.03,5.63,3.95);
  label(s,'A specific failure gives direction',1.12,2.30,5.16);
  code(s,'Illustrative feedback:\n"The reader assumed jumps\nwere allowed."',1.11,3.05,5.17,1.42,18);
  t(s,'Revise the park scene.\nShow a height jump beside\na continuous walk.',1.13,4.65,5.12,1.18,21);
  label(s,'Gradient-descent intuition',7.03,2.30,5.16,C.model);
  code(s,'R_next = revise(R, feedback)',7.02,3.05,5.17,.95,19);
  t(s,'Generate, diagnose, edit, retest.\nTextual criticism guides the update.\nThe model weights can stay fixed.',7.05,4.45,5.12,1.18,21);
  note(s,'ProTeGi (Pryzant et al., 2023) optimises prompts with natural-language criticism and candidate selection. TextGrad applies textual feedback to variables in compound AI systems. These are related methods, not evidence for this proof-teaching system. Our proposed application revises a representation proposal or its prompt using source checks, expert feedback or learner-task evidence. The quoted feedback is an illustrative failure, not an observed participant response. LLM criticism is a proxy; actual understanding requires learner evidence. This is textual optimisation over discrete explanations, not a literal numeric derivative of the world description. No optimiser or weight training has been implemented.', ['protegi','textgrad']);
}
{
  const s=base('Theory · selection rule','Retain the best assessed explanation',6);
  t(s,'L_best(k + 1) = min(L_best(k), L(candidate))',.98,1.98,11.34,.72,28,{fontFace:'Cambria Math',color:C.lean});
  t(s,'Lower L means fewer errors or less confusion on a fixed evaluation.',.98,2.77,11.34,.55,22);
  outline(s,.90,3.48,5.63,2.56);outline(s,6.80,3.48,5.63,2.56);
  label(s,'Evaluate and compare',1.13,3.69,5.15);
  t(s,'Check mathematical fidelity.\nTest inference and transfer.\nKeep the better assessed draft.\nRe-test on held-out questions.',1.13,4.23,5.15,1.60,21);
  label(s,'The precise guarantee',7.03,3.69,5.15,C.model);
  t(s,'With a fixed scoring rule,\nbest recorded loss cannot increase.\nThat does not guarantee a global\noptimum or learning every proof.',7.03,4.23,5.15,1.60,21);
  note(s,'L is a proposed lower-is-better assessment loss, combining task error, unsupported mathematical claims and explanatory burden with frozen rules. The displayed minimum identity follows from retaining the previous best candidate in the comparison set: its recorded score cannot get worse under a fixed scoring rule. This is not a theorem that the search reaches an optimal representation, that noisy/proxy scores reflect real comprehension, or that any learner can understand any proof. Local search can stall, evaluators can be wrong and the reader can lack prerequisites. Keep scored versions, source/condition checks and held-out transfer tasks; stop within explicit evaluation/API budgets. A small exploratory implementation can use LLM edits and comparison without training model weights.', ['protegi','textgrad']);
}

{
  const s=base('Worked planner example','Worked input → planner → explanation',7);
  rect(s,.9,2.17,3.7,3.54);label(s,'Example input',1.12,2.40,3.15);
  t(s,'h : [0,1] → ℝ\ncontinuous; 100 → 300\nTarget: reach 200\nReader: new to analysis\nAsk: why no skipped level?\nTools: path, walker, zoom',1.12,3.02,3.25,2.45,18);
  label(s,'LLM planner',4.91,2.30,3.0,C.model);
  t(s,'Try: park, thermostat,\nor a height graph',4.87,2.83,3.15,.54,15.5,{color:C.muted,align:'center'});
  network(s,5.23,3.52,2.2,.94,true);
  t(s,'Propose, test, revise',4.82,5.03,3.25,.53,18,{color:C.model,align:'center'});
  ln(s,4.72,3.85,5.02,3.85,C.ours,undefined,true);ln(s,7.82,3.85,8.15,3.85,C.ours,undefined,true);
  rect(s,8.38,2.17,4.02,3.54);label(s,'Proposed output',8.59,2.40,3.58,C.ours);
  t(s,'World: a park walk\nShow route + 200 marker.\nContrast a height jump.\nExplain boundary point s.\nAsk a transfer question.\nMap continuity ↔ no jumps.',8.59,3.02,3.55,2.45,18);
  note(s,'This is a worked planner design example, not a captured model run. Input contains the intermediate-value theorem conditions, a beginner learner brief, an explicit why question and rendering capabilities. The planner can compare park, thermostat, graph or other ideas; these candidates are not an exhaustive enum. The shown proposed park output is a concrete explanatory sequence with the mapping continuity=no jumps and a supremum zoom if useful. It does not claim model weights were updated or that the model automatically solved the reasoning. Iteration can revise the world, explanatory order, scene and questions after evidence of misunderstanding. Lean/context data and mathematical review support the planner; generic tool calls render its selected explanation.', ['info','ivt','protegi']);
}

{
  const s=base('Example 1 · set reasoning','Overlapping rings can make exclusion visible',8);
  t(s,'(A ∪ B)ᶜ = Aᶜ ∩ Bᶜ',.96,1.95,11.4,.65,29,{fontFace:'Cambria Math',color:C.lean});
  rect(s,1.0,2.93,5.7,2.63,V.blue,undefined,C.border);
  ring(s,1.71,3.19,2.28,2.02,C.lean);ring(s,3.35,3.19,2.28,2.02,C.model);
  s.addShape(S.ellipse,{x:1.71,y:3.19,w:2.28,h:2.02,fill:{color:C.bg,transparency:100},line:{color:C.lean,width:1.5}});
  t(s,'A',2.31,3.91,.5,.5,25);t(s,'B',4.49,3.91,.5,.5,25);
  dot(s,6.03,4.24,.13,C.ours);t(s,'x',6.15,4.09,.4,.45,22);t(s,'Universe U',1.13,3.02,2.4,.37,16,{color:C.muted});
  label(s,'The same membership condition',7.18,2.93,5.1);
  t(s,'x is outside A ∪ B\n⇔ neither A nor B contains x\n⇔ x is in both complements',7.18,3.69,5.13,1.7,24);
  note(s,'Set.compl_union uses one fixed universe for complements. Membership in the complement of the union means not(x in A or x in B), equivalent to x not in A and x not in B. The diagram makes membership combinations inspectable without asserting that every region is inhabited. A learner can place x and explain its status. This is a hand-authored candidate explanation, not an extracted trace or compulsory representation.', ['sets']);
}
{
  const s=base('Same theorem · different readers','One proof, different explanatory worlds',9);
  label(s,'Region-based explanation',.98,2.04,5.1);label(s,'Entrance story',7.04,2.04,5.1,C.model);
  ring(s,1.49,2.92,1.63,1.45,C.lean);ring(s,2.69,2.92,1.63,1.45,C.model);
  dot(s,4.75,3.84,.12,C.ours);t(s,'Outside both regions',1.27,4.74,4.75,.64,25);
  ['A','B'].forEach((v,i)=>{const x=7.5+i*2.20;outline(s,x,2.91,1.4,1.72);t(s,v,x+.37,3.05,.65,.5,27);ln(s,x+.24,3.80,x+1.13,4.34,C.ours,undefined,false,2);ln(s,x+.24,4.34,x+1.13,3.80,C.ours,undefined,false,2);});
  t(s,'No entrance works\n⇔ A fails and B fails',7.08,4.77,5.16,.9,24);
  note(s,'For the entrance story, A means entrance A works and B means entrance B works. No entrance works is not(A or B), equivalent to both failing. Preserve inclusive or and negate the entire condition. Do not invent an ordering or dependency between entrances. These are possible explanations for different reader needs, not fixed learning-style categories. Their usefulness needs evaluation.', ['sets','gentner']);
}
function packing(packed){
  const s=base('Example 2 · finite counting',packed?'Capacity forces a shared box':'Six objects and five boxes',packed?11:10);
  t(s,'General claim: n + 1 distinct objects assigned to n boxes ⇒ a collision',.96,1.95,11.4,.66,25,{fontFace:'Cambria Math',color:C.lean});
  for(let i=0;i<5;i++){outline(s,1.1+i*1.45,3.32,1.20,1.45,'!!bin_'+i);t(s,String(i+1),1.42+i*1.45,4.85,.55,.45,19,{color:C.muted,align:'center'});}
  for(let i=0;i<6;i++){
    const x=packed?(1.37+(i<5?i:0)*1.45):(1.37+i*1.05);
    const y=packed?(i===5?3.48:4.08):2.70;
    t(s,String(i+1),x,y,.55,.49,22,{bold:true,color:C.bg,fill:{color:i===5?C.model:C.lean},line:{color:C.bg},align:'center',objectName:'!!counter_'+i});
  }
  outline(s,8.78,2.96,3.63,2.77);
  label(s,'Counting argument',9.0,3.2,3.17,C.ours);
  t(s,packed?'At most one per box\nwould fit at most n.\nBut there are n + 1.':'Each object goes\nto exactly one box.\nAvoid a shared box?',9.0,3.89,3.26,1.51,23);
  note(s,'Every distinct object is assigned to exactly one of the n boxes. If every box contains at most one object, at most n objects are assigned, contradicting n+1. Morph into slide11 preserves all six counters and puts two in box1. This one assignment is an instance, while the counting bound supplies the general proof. Allocation, seating or an inequality could be alternative explanations. Formal correspondence: Fintype.exists_ne_map_eq_of_card_lt; no local Lean build has been run.', ['pigeon']);
}
packing(false);packing(true);
{
  const s=base('Example 3 · real analysis','A park walk and intermediate values',12);
  t(s,'Continuous h : [0,1] → ℝ; h(0)=100, h(1)=300 ⇒ some h(t)=200.',.96,1.94,11.4,.71,24,{fontFace:'Cambria Math',color:C.lean});
  const x0=1.15,w=6.43,bottom=5.48,y=h=>bottom-(h-50)*.011;
  ln(s,x0,2.8,x0,5.52,C.border);ln(s,x0,5.52,x0+w,5.52,C.border);
  ln(s,x0,y(200),x0+w,y(200),C.border,undefined,false,.8);
  const height=t=>100+200*t+50*Math.sin(2*Math.PI*t);
  for(let i=0;i<64;i++){const a=i/64,b=(i+1)/64;ln(s,x0+a*w,y(height(a)),x0+b*w,y(height(b)),C.lean,undefined,false,2.1);}
  [.12,.36,.65].forEach(a=>tree(s,x0+a*w-.18,y(height(a))));person(s,x0+.43*w,y(height(.43)));
  [.25,.5,.75].forEach(a=>dot(s,x0+a*w-.04,y(200)-.04,.08,C.ours));
  t(s,'100 m',1.26,4.98,1.4,.35,18);t(s,'300 m',6.59,2.54,1.35,.35,18);t(s,'200 m',7.45,3.35,.8,.35,16,{color:C.ours});
  t(s,'Time along the walk, t',2.4,5.65,4.5,.38,18,{color:C.muted,align:'center'});
  label(s,'The correspondence',8.3,2.93,4.1,C.ours);
  t(s,'Time ↔ parameter t\nHeight ↔ function h(t)\nNo jumps ↔ continuity\nMeeting a level ↔ h(t) = 200',8.3,3.62,4.1,2.1,21);
  note(s,'The diagram is height over time, not a physical map. Its illustrative curve h(t)=100+200t+50 sin(2πt) has the stated endpoints and meets200 at1/4,1/2,3/4. Trees/walker support the story without implying monotone ascent. The theorem holds for any continuous real-valued height along the route. The picture suggests the result but cannot establish it universally. The following slide explains a continuity/completeness argument. Mathlib intermediate_value_Icc supplies theorem correspondence, not a claim that this is the library proof trace.', ['ivt']);
}

{
  const s=base('The proof inside the park metaphor','Explain why the walker cannot miss the level',13);
  code(s,'S = { t ∈ [0,1] | h(t) < 200 }\ns = sup S',.94,2.04,11.45,1.08,21);
  const cases=[['h(s) < 200','Continuity gives t > s with h(t) < 200.','Then t ∈ S contradicts s being an upper bound.'],['h(s) > 200','Continuity gives a gap below s with no S.','The supremum forces a member of S into that gap.']];
  cases.forEach(([a,b,c],i)=>{const y=3.27+i*1.27;outline(s,.94,y,11.45,1.12);label(s,a,1.13,y+.13,2.30,i===0?C.lean:C.model);t(s,b,3.55,y+.08,8.55,.43,21);t(s,c,3.55,y+.57,8.55,.43,20,{color:C.muted});});
  note(s,'This candidate strategy is not a claim about the exact mathlib derivation. S is nonempty because h(0)=100 and bounded by1. Endpoint continuity gives S points after0 and no S near1, so0<s<1. If h(s)<200, continuity gives t>s with h(t)<200, contradicting the upper bound. If h(s)>200, continuity gives a gap below s containing no S, contradicting the supremum approximation property. Thus h(s)=200. S need not be an initial interval, and s is not necessarily a first crossing. An alternative formal derivation must be checked separately and labelled as an explanatory expansion.', ['ivt']);
}
{
  const s=base('Example 4 · infinitely many primes','Euclid’s argument as a construction machine',14);
  const steps=[['Any finite list','p₁, p₂, …, pₖ'],['Construct','N = p₁p₂…pₖ + 1'],['Take a prime factor','q divides N']];
  steps.forEach(([a,b],i)=>{const x=.94+i*4.07;outline(s,x,2.28,3.7,1.69);label(s,a,x+.16,2.51,3.37);t(s,b,x+.15,3.17,3.4,.56,25,{fontFace:'Cambria Math',align:'center'});if(i<2)ln(s,x+3.76,3.11,x+4.0,3.11,C.ours,undefined,true);});
  t(s,'Every listed prime leaves remainder 1 when dividing N.\nIf q were listed, it would divide N and N − 1, hence 1: impossible.',1.0,4.29,11.25,1.03,25);
  code(s,'2·3·5·7·11·13 + 1 = 30,031 = 59·509',.97,5.42,11.4,.78,20);
  note(s,'For any finite list of primes the product is at least1, so N=product+1≥2 has a prime divisor q. A listed q would divide both N and the product, hence their difference1, impossible. Thus q lies outside the list; it need not exceed every listed prime. The deliberately composite example is30031=59×509, both factors prime. The general construction proves infinitude. The referenced library proof uses n!+1, so this finite-list route is an explanatory alternative to review/formalise independently, not a verbatim source trace.', ['primes','factor']);
}
{
  const s=base('Fidelity across representations','Check what each explanatory world might hide',15);
  const rows=[['Rings','Negating “A or B” means neither; keep one universe.'],['Blocks','Every object is assigned once; capacity is finite.'],['Park','Continuity is essential; jumps can skip a height.'],['Prime machine','Product + 1 may be composite; find a prime factor.']];
  rows.forEach(([a,b],i)=>{const y=2.02+i*.91;rect(s,.94,y,11.43,.79);label(s,a,1.12,y+.15,2.66);t(s,b,4.0,y+.08,8.16,.6,22);});
  note(s,'These are case-specific fidelity questions, not four compulsory world assignments. Another representation may preserve the relationships or reveal them more clearly. Formal checking certifies the selected theorem under trust assumptions; schema/reference checks support provenance and renderability. Neither automatically certifies a metaphor or learner understanding. A different valid argument can be useful if reviewed and labelled as an explanatory expansion.', ['check']);
}
{
  const s=base('Open representation proposal','Record the chosen world and its correspondence',16);
  const proposal={proofId:'ivt-case',learner:'new to real analysis',world:'a walk through a park',mapping:{t:'time',h_t:'height',continuity:'no jumps'},tools:['path','walker','zoom','caption'],limits:['drawing alone is not a universal proof']};
  code(s,'{\n'+Object.entries(proposal).map(([k,v])=>'  '+JSON.stringify(k)+': '+JSON.stringify(v)).join(',\n')+'\n}',.94,2.0,6.45,4.15,16.5);
  label(s,'The world field is open',7.68,2.17,4.66,C.ours);
  t(s,'Link mathematical claims.\nDescribe the correspondence.\nCompose available tools.\nRequest a new tool if needed.\nKeep alternative proposals.',7.68,2.98,4.66,2.8,23);
  note(s,'This is a hand-authored fragment, not model output or a valid standalone contract. world is not an enum limited to these examples. ProofRecord stores the theorem/context; RepresentationProposal stores learner, world, narrative, claim links, limitations and alternatives; RenderPlan realises supported proposals through extensible primitives and optional ToolRequests. Keep a common inspectable envelope without prescribing common visual form. An unsupported operation is a capability gap, not evidence that its metaphor is mathematically wrong. New mathematical arguments require independent validation, while free prose and analogy still need expert/learner review.');
}
{
  const s=base('Evaluation','Test understanding of the chosen explanation',17);
  label(s,'Technical comparison',.99,2.04,5.4);label(s,'Learner pilot',6.97,2.04,5.4,C.model);
  t(s,'4 proofs × 2 learner briefs\n× 3 starts = 24 search runs.\nReview fidelity and tool gaps.',.99,2.72,5.40,1.78,23);
  t(s,'Target 12 consenting learners.\nReviewed text versus a chosen\nAI explanation of the same proof.',6.97,2.72,5.35,1.78,23);
  t(s,'Counterbalance proof/order; test assumptions, inference and transfer.\nLog chosen worlds, errors and learner-driven revisions.',.99,5.04,11.34,1.03,23);
  note(s,'The technical pilot targets4 families×2 reader briefs×3 independent starts=24 search runs, with every initial proposal and revision logged. Freeze source context, model/version, requests and budgets. Review correspondence, unsupported claims, reader suitability and capability gaps; retain failures and log repairs separately. Do not require the four example worlds: another world or the same world for two cases may be appropriate. For a consenting human pilot, target12 readers with stated prerequisites, each seeing4 distinct proof tasks once:2 reviewed source-linked text explanations and2 AI-chosen explanations, counterbalanced by proof/order. Review both conditions for fidelity and prerequisite information. This tests the whole chosen explanation, not the isolated effect of a medium; a later study can compare static/interactive versions of one world. Record time, prior knowledge, missing data and actual recruitment. These pilot targets are not a powered population-learning claim.');
}
{
  const s=base('Understanding tasks','Ask questions that expose the central inference',18);
  const tasks=[['Rings','Is “(not A) or B” equivalent to “not (A or B)”?'],['Blocks','Why can n boxes hold at most n if none is shared?'],['Park','If height jumps, can the walker skip 200 m?'],['Primes','N is composite. Why does the proof still work?']];
  tasks.forEach(([a,b],i)=>{const y=2.04+i*.91;outline(s,.94,y,11.44,.80);label(s,a,1.12,y+.16,2.5);t(s,b,3.77,y+.09,8.35,.6,22);});
  note(s,'Candidate diagnostic prompts must be refined and trialled, not treated as a validated instrument. Use explicit parentheses in the first question so it tests negation scope rather than ambiguous language. The remaining tasks test the capacity bound, necessity of continuity and the prime-divisor inference. Freeze prerequisite information and scoring anchors, anonymise answers, score without condition labels and second-score a subset. Comments about what helped or misled can guide revisions without being mistaken for evidence of comprehension.');
}
{
  const s=base('Build plan · weeks 1–3','Build representation choice into the prototype',19);
  label(s,'Week / owner',.94,2.0,2.2,C.muted);label(s,'Deliverable',3.25,2.0,4.4,C.muted);label(s,'Acceptance check',8.03,2.0,4.2,C.muted);
  const rows=[['26 Oct–1 Nov\nA: proof context','Two pinned theorem selections\nContext records + learner briefs','Source and assumptions reviewed;\nmanual annotations disclosed'],['2–8 Nov\nB: scenes · A: checks','General scene tools + mappings\nRings, tokens and path prototypes','One theorem can be explained\nin two different worlds'],['9–15 Nov\nA + B: model','AI chooses world and composes it\nAlternatives, tool requests and logs','Choice uses proof + reader brief;\naccepted proposals replay']];
  rows.forEach((r,i)=>{const y=2.63+i*1.22;rect(s,.88,y-.08,11.6,1.14);t(s,r[0],.96,y,2.07,1.06,18,{color:C.lean});t(s,r[1],3.25,y,4.45,1.06,19);t(s,r[2],8.03,y,4.18,1.06,19);});
  note(s,'Roles are proposed, not assigned names. A owns lean/, corpus/, schemas/ and mathematical claim validation; B owns backend/planner.py and frontend/ scene tools. Start integration with sets/counting, then add analysis/primes. Pin sources/toolchains, preserve licences, build/check inputs and inspect trust assumptions. Label cached/manual context. The planner chooses from proof and reader information, not a theorem-kind-to-world lookup table. A shared envelope does not prescribe a common visual form. Retain new capability requests rather than silently substitute an unsuitable template.');
}
{
  const s=base('Research plan · weeks 4–6','Freeze cases, then evaluate the choices',20);
  label(s,'Week / owner',.94,2.0,2.2,C.muted);label(s,'Deliverable',3.25,2.0,4.4,C.muted);label(s,'Acceptance check',8.03,2.0,4.2,C.muted);
  const rows=[['16–22 Nov\nA + B','Four cases + two learner briefs\nReviewed tasks, mappings and limits','Cases span logic, counting,\nanalysis and number theory'],['23–29 Nov\nA + B','24 search runs + expert reviews\nLearner pilot, if recruited','Retain failures and tool gaps;\nscore task answers blind'],['30 Nov–7 Dec\nA + B','Results + live/replay demonstration\nSources, prompts and run guide','Another member can reproduce\nthe chosen explanations']];
  rows.forEach((r,i)=>{const y=2.63+i*1.22;rect(s,.88,y-.08,11.6,1.14);t(s,r[0],.96,y,2.07,1.06,18,{color:C.lean});t(s,r[1],3.25,y,4.45,1.06,19);t(s,r[2],8.03,y,4.18,1.06,19);});
  note(s,'Dates are proposed allocations within the supplied course schedule, not verified portal entries. Freeze theorem families, reader briefs, scoring and selection settings before collection. Example worlds remain illustrations, not target labels the AI must reproduce. Week5 records24 independent search runs and every proposal/revision, reviews, choices, tool gaps, revisions and actual recruitment. Week6 freezes accepted explanations with offline replay. Save source/export hashes, model/prompt settings, raw proposals, mapping reviews, tool calls, timing/usage and anonymised task scores. Demo slides are due7December for9/11December presentations. Use the remaining time for the report and reproducibility, without new final-buffer features.');
}
{
  const s=base('Scope and checks','Record creative choices and their limits',21);
  const rows=[['A new metaphor needs a new tool','Keep the proposal; record the missing operation.'],['An explanation adds a proof step','Check the new mathematical argument separately.'],['An attractive scene misleads','Record the failure and revise the mapping.'],['Too few learners can participate','Report technical evidence; leave learning claims open.']];
  rows.forEach(([a,b],i)=>{const y=2.03+i*.94;label(s,a,.99,y,5.5);t(s,b,6.92,y,5.43,.81,22,{color:C.ours});});
  note(s,'Keep promising unsupported proposals as evidence about capability needs. Distinguish source-derived explanations, different valid arguments and intuition-only scenes. Source/reference checks cannot validate every sentence or metaphor. A small first implementation may have finite renderable tools while the research aim remains open representation search. Hardware, broad theorem coverage and trained selection models are later stages. No prototype, experiment or learner outcome is claimed by these slides.', ['check']);
}
{
  const s=base('References and status','Theory, formal targets and proposal status',22);
  const links=[['ProTeGi (2023) · textual gradients','protegi'],['TextGrad · feedback optimisation','textgrad'],['Gentner (1983) · analogy','gentner'],['Ainsworth (2006) · DeFT','deft'],['Lean context extraction','info'],['Proof checking and trust','check'],['De Morgan · Set.compl_union','sets'],['Finite pigeonhole principle','pigeon'],['Intermediate value theorem','ivt'],['Infinitude of primes','primes'],['Existence of a prime divisor','factor']];
  links.forEach(([a,k],i)=>{const col=i<6?0:1,row=i<6?i:i-6;t(s,a,.98+col*6.1,1.90+row*.60,5.3,.50,19,{hyperlink:{url:refs[k]}});});
  t(s,'Hand-authored examples; formal builds and implementation are pending.',.98,5.68,11.4,.55,20,{color:C.ours});
  note(s,'Theory motivates relational correspondence and task-sensitive choice, not a claim of improved learning. Official mathlib references establish theorem correspondence. Candidate arguments were reviewed mathematically during drafting, but no local Lean build, extraction, formalised expansion, model run, renderer or participant study has been completed. In particular the library prime proof uses factorial+1, while the displayed finite-list product+1 argument is an explanatory alternative. All figures are native editable shapes. Libron is embedded with its licence retained. No submission is claimed.',Object.keys(refs));
}
pptx.writeFile({fileName:path.join(__dirname,'proof-explanation-studio-revised.pptx')});
require('node:fs').writeFileSync(path.join(__dirname,'animation-plan.json'),JSON.stringify({morphSlides,morphDuration:1.15,background:{color:C.bg,texture:'assets/charcoal-paper.png'}},null,2)+'\n');
