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
const morphSlides = [6];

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
  const s=base('Research aim','AI chooses how to explain a Lean proof',1);
  t(s,'One proof. Different readers. Different explanations.',.94,2.05,11.4,.8,29);
  const names=['Rings and regions','Objects and capacity','A walk through a park'];
  names.forEach((v,i)=>{const x=.94+i*4.12;outline(s,x,3.25,3.77,1.72);label(s,v,x+.18,4.25,3.43,i===1?C.model:C.lean);});
  ring(s,1.70,3.55,.70,.55,C.lean);ring(s,2.14,3.55,.70,.55,C.model);
  [0,1,2].forEach(i=>rect(s,5.84+i*.45,3.60,.31,.31,C.lean));
  ln(s,9.63,4.12,11.34,3.83,C.ours,undefined,false,2);person(s,10.35,4.0);
  t(s,'The mathematics stays fixed. The explanatory world is open.',.98,5.45,11.3,.62,24,{color:C.ours});
  note(s,'The research aim is adaptive representation choice, not a universal diagram template. The AI chooses how to explain an existing checked proof for a particular reader. Mathematical source information and general-purpose tools support that search. The same proof may support several useful representations. These examples are hand-authored candidate explanations, not outputs from an implemented system. We have not established that a model finds an optimal representation.');
}
{
  const s=base('Research hypothesis','A gradient-descent view of explanation',2);
  t(s,'min_R L(R; P, learner)',.98,1.96,11.34,.72,30,{fontFace:'Cambria Math',color:C.lean});
  t(s,'Find a representation R that reduces learner error and preserves proof P.',.98,2.77,11.34,.62,23);
  const steps=[['Propose','Choose a world'],['Test','Find confusion'],['Revise','Use the feedback'],['Compare','Keep the best']];
  steps.forEach(([a,b],i)=>{const x=.96+i*3.16;outline(s,x,3.70,2.82,1.25);label(s,a,x+.18,3.88,2.46);t(s,b,x+.18,4.39,2.46,.40,18);if(i<3)ln(s,x+2.88,4.31,x+3.10,4.31,C.ours,undefined,true);});
  t(s,'Hypothesis: AI can find understandable explanations through feedback.',.98,5.25,11.3,1.05,26);
  note(s,'Our reasoning is that explanation design can be formulated as an optimisation problem. P is the checked proof, R is a representation and L measures errors on fixed learner tasks. Mathematical fidelity is a hard acceptance gate; a misleading candidate cannot win merely by looking clearer. We therefore hypothesise that an AI can generate candidates, use feedback as a direction and search for a representation that makes the proof understandable. This is our research motivation, not a theorem that all learners can understand all proofs. Representations are discrete, so gradient descent here is a textual-feedback analogy rather than a literal differentiable objective with a numerical gradient. ProTeGi and TextGrad supply related feedback-optimisation methods, not validation of this proof-teaching application. Compare initial and final candidates on held-out tasks within a bounded budget, with expert fidelity review. No optimiser, model run or learner study has been implemented.', ['protegi','textgrad']);
}

{
  const s=base('Worked planner example','Proof + learner → AI → explanation',3);
  rect(s,.9,2.17,3.7,3.54);label(s,'Input',1.12,2.40,3.15);
  t(s,'Continuous h : [0,1] → ℝ\nh(0)=100; h(1)=300\nGoal: some h(t)=200\nReader: new to analysis\nQuestion: why no skipped level?',1.12,3.02,3.25,2.40,18);
  label(s,'AI planner',4.91,2.30,3.0,C.model);
  t(s,'Park? Thermostat? Graph?',4.87,2.96,3.15,.54,16,{color:C.muted,align:'center'});
  network(s,5.23,3.67,2.2,.94,true);
  t(s,'Propose → test → revise',4.82,5.12,3.25,.53,18,{color:C.model,align:'center'});
  ln(s,4.72,4.0,5.02,4.0,C.ours,undefined,true);ln(s,7.82,4.0,8.15,4.0,C.ours,undefined,true);
  rect(s,8.38,2.17,4.02,3.54);label(s,'One proposed output',8.59,2.40,3.58,C.ours);
  t(s,'A walk through a park\nMark the 200 m level.\nContrast a height jump.\nExplain the boundary point.\nAsk: what if jumps are allowed?',8.59,3.02,3.55,2.40,18);
  note(s,'This is a worked planner design example, not a captured model run. Input contains the intermediate-value theorem conditions, a beginner learner brief, an explicit why question and rendering capabilities. The planner can compare park, thermostat, graph or other ideas; these candidates are not an exhaustive enum. The shown proposed park output is a concrete explanatory sequence with the mapping continuity=no jumps and a supremum zoom if useful. It does not claim model weights were updated or that the model automatically solved the reasoning. Iteration can revise the world, explanatory order, scene and questions after evidence of misunderstanding. Lean/context data and mathematical review support the planner; generic tool calls render its selected explanation.', ['info','ivt','protegi']);
}

{
  const s=base('Example 1 · set reasoning','Sets: exclusion through rings',4);
  t(s,'(A ∪ B)ᶜ = Aᶜ ∩ Bᶜ',.96,1.95,11.4,.65,29,{fontFace:'Cambria Math',color:C.lean});
  rect(s,1.0,2.93,5.7,2.63,V.blue,undefined,C.border);
  ring(s,1.71,3.19,2.28,2.02,C.lean);ring(s,3.35,3.19,2.28,2.02,C.model);
  s.addShape(S.ellipse,{x:1.71,y:3.19,w:2.28,h:2.02,fill:{color:C.bg,transparency:100},line:{color:C.lean,width:1.5}});
  t(s,'A',2.31,3.91,.5,.5,25);t(s,'B',4.49,3.91,.5,.5,25);
  dot(s,6.03,4.24,.13,C.ours);t(s,'x',6.15,4.09,.4,.45,22);t(s,'Universe U',1.13,3.02,2.4,.37,16,{color:C.muted});
  label(s,'Outside the union = outside both',7.18,2.93,5.1);
  t(s,'x is outside A ∪ B\n⇔ neither A nor B contains x\n⇔ x is in both complements',7.18,3.69,5.13,1.7,24);
  note(s,'Set.compl_union uses one fixed universe for complements. Membership in the complement of the union means not(x in A or x in B), equivalent to x not in A and x not in B. The diagram makes membership combinations inspectable without asserting that every region is inhabited. A learner can place x and explain its status. This is a hand-authored candidate explanation, not an extracted trace or compulsory representation.', ['sets','gentner','deft']);
}
function packing(packed){
  const s=base('Example 2 · finite counting',packed?'Capacity forces a shared box':'Six objects and five boxes',packed?6:5);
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
  note(s,'Every distinct object is assigned to exactly one of the n boxes. If every box contains at most one object, at most n objects are assigned, contradicting n+1. Morph into slide6 preserves all six counters and puts two in box1. This one assignment is an instance, while the counting bound supplies the general proof. Allocation, seating or an inequality could be alternative explanations. Formal correspondence: Fintype.exists_ne_map_eq_of_card_lt; no local Lean build has been run.', ['pigeon']);
}
packing(false);packing(true);
{
  const s=base('Example 3 · real analysis','Analysis: a walk cannot skip a height',7);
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
  note(s,'The diagram is height over time, not a physical map. Its illustrative curve h(t)=100+200t+50 sin(2πt) has the stated endpoints and meets200 at1/4,1/2,3/4. Trees/walker support the story without implying monotone ascent. The theorem holds for any continuous real-valued height along the route. The picture suggests the result but cannot establish it universally. A separate explanation can zoom into the boundary s=sup{t∈[0,1] | h(t)<200}. The set is nonempty and bounded. Endpoint continuity gives 0<s<1. If h(s)<200, continuity gives a later set member, contradicting the upper bound. If h(s)>200, continuity gives a gap below s contradicting supremum approximation. Thus h(s)=200. The set need not be an initial interval and s need not be the first crossing. This alternate argument needs independent checking. Mathlib intermediate_value_Icc supplies theorem correspondence, not a claim that this is the library proof trace.', ['ivt']);
}

{
  const s=base('Example 4 · infinitely many primes','Primes: construct a number outside the list',8);
  const steps=[['Any finite list','p₁, p₂, …, pₖ'],['Construct','N = p₁p₂…pₖ + 1'],['Take a prime factor','q divides N']];
  steps.forEach(([a,b],i)=>{const x=.94+i*4.07;outline(s,x,2.28,3.7,1.69);label(s,a,x+.16,2.51,3.37);t(s,b,x+.15,3.17,3.4,.56,25,{fontFace:'Cambria Math',align:'center'});if(i<2)ln(s,x+3.76,3.11,x+4.0,3.11,C.ours,undefined,true);});
  t(s,'No listed prime divides N: each leaves remainder 1.\nIf q were listed, it would divide N and N − 1, hence 1: impossible.',1.0,4.29,11.25,1.03,25);
  code(s,'2·3·5·7·11·13 + 1 = 30,031 = 59·509',.97,5.42,11.4,.78,20);
  note(s,'For any finite list of primes the product is at least1, so N=product+1≥2 has a prime divisor q. A listed q would divide both N and the product, hence their difference1, impossible. Thus q lies outside the list; it need not exceed every listed prime. The deliberately composite example is30031=59×509, both factors prime. The general construction proves infinitude. The referenced library proof uses n!+1, so this finite-list route is an explanatory alternative to review/formalise independently, not a verbatim source trace.', ['primes','factor']);
}
{
  const s=base('Implementation','How we build it',9);
  const stages=[['Lean exporter','Pinned theorem + context'],['Python planner','World, mapping + tool calls'],['React / SVG','Objects + interactions']];
  stages.forEach(([a,b],i)=>{const x=.95+i*4.10;outline(s,x,2.05,3.72,1.47);label(s,a,x+.18,2.27,3.36);t(s,b,x+.18,2.86,3.36,.42,18);if(i<2)ln(s,x+3.78,2.83,x+4.04,2.83,C.ours,undefined,true);});
  code(s,'world: "a park walk"\nmapping: time ↔ t; height ↔ h(t)\ntools: path, walker, level marker, zoom',.96,3.91,7.13,1.69,18);
  t(s,'Check links + claims.\nReview the metaphor.\nSave scenes for replay.',8.43,3.94,3.96,1.62,21);
  note(s,'This is a hand-authored fragment, not model output or a valid standalone contract. world is not an enum limited to these examples. ProofRecord stores the theorem/context; RepresentationProposal stores learner, world, narrative, claim links, limitations and alternatives; RenderPlan realises supported proposals through extensible primitives and optional ToolRequests. Keep a common inspectable envelope without prescribing common visual form. An unsupported operation is a capability gap, not evidence that its metaphor is mathematically wrong. New mathematical arguments require independent validation, while free prose and analogy still need expert/learner review.');
}
{
  const s=base('Evaluation','Does the chosen explanation help?',10);
  outline(s,.94,2.10,5.62,2.25);outline(s,6.81,2.10,5.62,2.25);
  label(s,'24 search runs',1.15,2.34,5.15);
  t(s,'4 proofs × 2 briefs × 3 starts\nCompare first and final drafts.\nCount errors and tool gaps.',1.15,3.00,5.15,1.10,20);
  label(s,'Pilot: 12 learners',7.03,2.34,5.15,C.model);
  t(s,'Reviewed text versus AI explanation\nSame proofs; balanced order\nScore inference and transfer.',7.03,3.00,5.15,1.10,20);
  label(s,'Example task',.99,4.88,2.65);
  t(s,'If the walker can jump, can they skip 200 m? Why?',3.61,4.87,8.65,.83,24);
  note(s,'The technical pilot targets4 families×2 reader briefs×3 independent starts=24 search runs, with every initial proposal and revision logged. Freeze source context, model/version, requests and budgets. Review correspondence, unsupported claims, reader suitability and capability gaps; retain failures and log repairs separately. Do not require the four example worlds: another world or the same world for two cases may be appropriate. For a consenting human pilot, target12 readers with stated prerequisites, each seeing4 distinct proof tasks once:2 reviewed source-linked text explanations and2 AI-chosen explanations, counterbalanced by proof/order. Review both conditions for fidelity and prerequisite information. This tests the whole chosen explanation, not the isolated effect of a medium; a later study can compare static/interactive versions of one world. Record time, prior knowledge, missing data and actual recruitment. These pilot targets are not a powered population-learning claim.');
}
{
  const s=base('Build plan · weeks 1–3','Build the first complete path',11);
  label(s,'Week / owner',.94,2.0,2.2,C.muted);label(s,'Deliverable',3.25,2.0,4.4,C.muted);label(s,'Done when',8.03,2.0,4.2,C.muted);
  const rows=[['26 Oct–1 Nov\nA: proof context','Two pinned proofs\nLean context records','Both build; source context\nand assumptions reviewed'],['2–8 Nov\nB: scenes · A: checks','Scene tools + fixtures\nRings, tokens and paths','One proof works in\ntwo different worlds'],['9–15 Nov\nA + B: model','AI proposals + feedback loop\nLogs and saved scenes','A generated explanation\npasses review and replays']];
  rows.forEach((r,i)=>{const y=2.63+i*1.22;rect(s,.88,y-.08,11.6,1.14);t(s,r[0],.96,y,2.07,1.06,18,{color:C.lean});t(s,r[1],3.25,y,4.45,1.06,21);t(s,r[2],8.03,y,4.18,1.06,20);});
  note(s,'Roles are proposed, not assigned names. A owns lean/, corpus/, schemas/ and mathematical claim validation; B owns backend/planner.py and frontend/ scene tools. Start integration with sets/counting, then add analysis/primes. Pin sources/toolchains, preserve licences, build/check inputs and inspect trust assumptions. Label cached/manual context. The planner chooses from proof and reader information, not a theorem-kind-to-world lookup table. A shared envelope does not prescribe a common visual form. Retain new capability requests rather than silently substitute an unsuitable template.');
}
{
  const s=base('Research plan · weeks 4–6','Test, revise and demonstrate',12);
  label(s,'Week / owner',.94,2.0,2.2,C.muted);label(s,'Deliverable',3.25,2.0,4.4,C.muted);label(s,'Done when',8.03,2.0,4.2,C.muted);
  const rows=[['16–22 Nov\nA + B','Four proof cases\nTasks + scoring rubric','Cases and assessment\nreviewed and frozen'],['23–29 Nov\nA + B','24 runs + expert review\nLearner pilot, if recruited','Failures kept; task\nanswers scored blind'],['30 Nov–7 Dec\nA + B','Results + demo\nSaved replay + run guide','Another member can\nreproduce the demo']];
  rows.forEach((r,i)=>{const y=2.63+i*1.22;rect(s,.88,y-.08,11.6,1.14);t(s,r[0],.96,y,2.07,1.06,18,{color:C.lean});t(s,r[1],3.25,y,4.45,1.06,21);t(s,r[2],8.03,y,4.18,1.06,20);});
  note(s,'Dates are proposed allocations within the supplied course schedule, not verified portal entries. Freeze theorem families, reader briefs, scoring and selection settings before collection. Example worlds remain illustrations, not target labels the AI must reproduce. Week5 records24 independent search runs and every proposal/revision, reviews, choices, tool gaps, revisions and actual recruitment. Week6 freezes accepted explanations with offline replay. Save source/export hashes, model/prompt settings, raw proposals, mapping reviews, tool calls, timing/usage and anonymised task scores. Demo slides are due7December for9/11December presentations. Use the remaining time for the report and reproducibility, without new final-buffer features.');
}
{
  const s=base('References and AI disclosure','Sources and AI disclosure',13);
  const links=[['ProTeGi · textual gradients','protegi'],['TextGrad · feedback optimisation','textgrad'],['Lean · context extraction','info'],['Lean · proof validation','check'],['De Morgan’s law','sets'],['Finite pigeonhole principle','pigeon'],['Intermediate value theorem','ivt'],['Infinitude of primes','primes']];
  links.forEach(([a,k],i)=>{const col=i<4?0:1,row=i%4;t(s,a,.98+col*6.1,2.07+row*.72,5.3,.52,21,{hyperlink:{url:refs[k]}});});
  t(s,'AI assistance: artwork, presentation code, literature review, research planning,\nproof examples, slide drafting, grammar and sentence structure.',.98,5.72,11.4,.66,15,{color:C.muted});
  note(s,'AI assisted with artwork and visual design, grammar and sentence structure, reviewing course material and literature, research planning, mathematical example drafting, slide drafting and presentation-generation code. The project description (page 6) requires declaring Generative AI use in development, implementation and any other part of the research project, with responsible, critical use in accordance with course instructions. Theory motivates relational correspondence and task-sensitive choice, not a claim of improved learning. Official mathlib references establish theorem correspondence. Candidate arguments were reviewed mathematically during drafting, but no local Lean build, extraction, formalised expansion, model run, renderer or participant study has been completed. In particular the library prime proof uses factorial+1, while the displayed finite-list product+1 argument is an explanatory alternative. All figures are native editable shapes. Libron is embedded with its licence retained. No submission is claimed.',Object.keys(refs));
}
pptx.writeFile({fileName:path.join(__dirname,'proof-explanation-studio-revised.pptx')});
require('node:fs').writeFileSync(path.join(__dirname,'animation-plan.json'),JSON.stringify({morphSlides,morphDuration:1.15,background:{color:C.bg,texture:'assets/charcoal-paper.png'}},null,2)+'\n');
