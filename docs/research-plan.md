# Research plan: from Lean proofs to human understanding

Updated 26 October 2026. The chosen direction is existing Lean proofs, explained by GenAI through representations chosen to fit the mathematics and learner. Worlds, narratives and media remain open; reusable tools support their realisation. Start on screen; tangible pieces are a longer-term goal. This is a proposal, not an implemented or evaluated system.

## 1. The research opportunity

A formal proof can establish a theorem without making its central idea accessible to a reader. We want to help humans inspect that reasoning, construct explanations and explore what its assumptions permit.

The input will be **existing Lean 4 proofs**, including human-written and AI-produced proofs. This gives the explainer an explicit formal source while leaving substantial questions about explanation and visual meaning.

OpenAI's [6 October 2026 mathematics release](https://openai.com/index/sharing-ai-progress-in-mathematics/) shares Lean formalizations and discusses improving mathematical exposition and human understanding. Its [math repository](https://github.com/openai/math) contains artifacts at different stages of verification; not every manuscript has a formalization. These are potential later case studies, not a ready student-level corpus. No proof from that collection has been built or checked locally for this project.

**Primary research question:** Can an LLM find an optimal explanation of a checked proof for a particular reader?

Define optimal relative to the proof, learner brief and stated inference/transfer assessment, with mathematical fidelity as a hard constraint. A bounded prototype can identify the best assessed candidate it tested; it cannot certify an optimum over every possible explanation. The learner comparison against reviewed text is a separate effectiveness question.

**Supporting questions:** Which constraints preserve faithfulness while allowing different useful explanations of the same proof? Do users understand assumptions and strategy, or merely find the presentation convincing? Which missing tools prevent useful ideas from being realised? Can suitable representations eventually support tangible interaction?

Helping humans develop new mathematics is the long-term ambition. The first study measures understanding, explanation authoring and bounded transfer; it cannot establish improved mathematical discovery.

## 2. Fixed mathematics, open explanatory worlds

Use three layers:

1. **Formal proof:** Lean declarations, types, goals, hypotheses, proof terms and available tactic-state information. Preserve scopes, dependencies and the exact theorem.
2. **Representation proposal:** the model chooses a world, narrative and medium for the learner, explaining its correspondence to central mathematical relations, claims, limits and alternatives.
3. **Tool realisation:** an extensible general interface supports drawing, text and interaction. The model plans supported operations or requests missing capabilities. The user can change, reject or retain the explanation.

Fix the theorem, assumptions and valid central relations while leaving the explanatory world open. Relational correspondence and the learner's task guide the choice: rings, blocks, a park walk, dialogue or symbolic reasoning may each help in context. The same proof can have several explanations, and different proofs may use the same world when it fits. There is no theorem-kind-to-world table, approved metaphor catalogue or required uniform proof display.

### The role of regex

Regex can locate or classify exported labels, but cannot choose the mathematical meaning or prescribe a representation from a tactic keyword.

The mathematical interpretation must come from Lean's elaborated information, rather than a tactic keyword alone. Lean's [processing pipeline](https://lean-lang.org/doc/reference/latest/Elaboration-and-Compilation/) includes parsing, elaboration and kernel checking. Its info trees store source-related metadata including proof states, providing a basis for an exporter whose exact interface needs a feasibility spike.

An output grammar can check syntax. Additional semantic checks must establish that referenced objects exist, types and scopes match, and an operation corresponds to its claimed proof event. Regex is therefore a supporting component, not a substitute for Lean's parser or mathematical checking.

### Inspectable correspondence

- **Object:** a term or finite collection with a type and a connection to the formal source.
- **Assumption:** a hypothesis and its scope.
- **Transformation:** before/after expressions linked to an equality or proof event.
- **Branch:** local goals and assumptions introduced by cases or induction.
- **Construction:** a witness or another object supplied by the proof.
- **Composition:** an arrangement connecting supported steps to the conclusion.

These are relationships to document, not a closed set of visual forms. Implement a small general tool interface first, extending it when a useful proposal needs more. A tool gap preserves the idea and records a capability request rather than forcing an unsuitable template. Physical layout does not itself establish a theorem. Hardware, sensing and tracking remain outside the first prototype.

## 3. A feasible first prototype

Start with **two existing short proofs** about sets and finite counting, then add analysis and primes only after the source-to-explanation/replay gate works. Target four proof families for the pilot; the illustrative cases below are candidates subject to extraction and review. Prefer inspectable reasoning before large automated derivations. Pin the source commit, Lean toolchain and dependency revisions; check permissions and preserve attribution.

Build the source project, record the theorem and definitions, inspect axiom dependencies and exclude admitted gaps from the main study. Lean's [proof-validation guidance](https://lean-lang.org/doc/reference/latest/ValidatingProofs/) explains why a successful build alone does not settle every trust question, including incomplete dependencies and the intended meaning of a statement. Record the checks actually performed.

### Export, propose, review, render

Export a compact record of theorem identity, types, local hypotheses, before/after goals for supported events, source locations and referenced declarations. Keep the source tactic script distinct from the resulting proof term.

Not every tactic exposes a readable series of conceptual substeps: automation such as `simp` may compress substantial reasoning. A different valid strategy or added intermediate argument is allowed, but needs independent mathematical review and separate formalisation where feasible, with its status disclosed. Label it as an explanatory alternative/expansion, not a recovered internal thought process, source trace or necessarily the source author's strategy.

Use shared proposed contracts: `ProofRecord` for checked source/context; `RepresentationProposal` for an open-text world, learner brief, narrative/medium, correspondence, claims/provenance, limits and alternatives; `RenderPlan` for versioned tool operations and content; and `ToolRequest` for missing capabilities. Give one pretrained model the proof record and learner brief before planning realisation. A common inspectable envelope permits different explanatory forms. Render accepted plans deterministically through supported tools, without executing arbitrary generated application code. Contract details are in the [development guide](development-guide.md#shared-data-boundary).

Structural validation catches missing IDs, invalid operations and out-of-scope references; formal checks support mathematical claims where possible. Neither certifies every analogy or sentence. Expert review assesses correspondence and fidelity; learner judgement assesses usefulness. Keep mathematical rejection, pending review and rendering gaps distinct. The user can inspect source/mapping, ask why an inference is allowed, request another representation, use supported interactions and edit the explanation.

The first technical gate is obtaining reliable exports from two proofs. If live integration is too expensive, pre-export and cache a fixed corpus, disclosing manual annotations and limitations. No Lean installation, model integration or interface has been created during this planning update.

### Improving a proposed explanation

Use a bounded propose–assess–revise loop: feedback may change the world, correspondence, sequence or questions. [ProTeGi](https://aclanthology.org/2023.emnlp-main.494/) and [TextGrad](https://www.nature.com/articles/s41586-025-08661-4) motivate textual optimisation without changing model weights. This is an application to investigate, not evidence that every proof can be taught successfully. Retaining the best assessed draft makes its recorded loss non-increasing under a fixed scoring rule. It does not guarantee a global optimum, accurate proxy scores or understanding for every learner. Freeze revision budgets and scoring, preserve all drafts, review mathematical fidelity and assess transfer on held-out learner questions.

### Candidate demonstrations

These are diverse **hand-authored illustrative explanations**, not AI outputs, locally checked exports or required world assignments. The linked mathlib declarations establish intended theorem correspondence; sources also appear in `presentation/build_proposal.cjs`.

- **Sets:** [`Set.compl_union`](https://leanprover-community.github.io/mathlib4_docs/Mathlib/Order/BooleanAlgebra/Set.html#Set.compl_union) can use overlapping rings in a fixed universe: outside the union means outside both sets. Alternatively, let A and B be visitors admitted by two entrances; visitors admitted by neither lie outside both. Preserve the fixed universe and inclusive union; a drawn region need not be inhabited.
- **Finite pigeonhole:** [`Fintype.exists_ne_map_eq_of_card_lt`](https://leanprover-community.github.io/mathlib4_docs/Mathlib/Data/Fintype/Pigeonhole.html#Fintype.exists_ne_map_eq_of_card_lt) can use n+1 distinct counters assigned to n boxes, each to exactly one box. If every box held at most one, there would be at most n counters, a contradiction. A displayed allocation is an instance; the counting bound supplies the general argument. Seating, allocation or symbolic inequalities may fit another learner.
- **Intermediate values:** [`intermediate_value_Icc`](https://leanprover-community.github.io/mathlib4_docs/Mathlib/Topology/Order/IntermediateValue.html#intermediate_value_Icc) can use a continuous park-walk height h on [0,1], with h(0)=100 and h(1)=300, to explain reaching 200 without assuming monotonicity. The picture is intuition. A separately justified strategy sets S={t in [0,1] : h(t)<200} and s=sup S. S is nonempty/bounded; endpoint continuity gives 0<s<1. If h(s)<200, continuity gives an S point beyond s; if h(s)>200, it gives a gap below s contradicting supremum approximation. Thus h(s)=200. S need not be an initial interval and s need not be the first crossing. This is an explanatory alternative to review/formalise separately, not a claim about the library trace.
- **Euclid:** [`Nat.exists_infinite_primes`](https://leanprover-community.github.io/mathlib4_docs/Mathlib/Data/Nat/Prime/Infinite.html#Nat.exists_infinite_primes) can use a construction: for any finite prime list form N=product+1, then take a [prime divisor](https://leanprover-community.github.io/mathlib4_docs/Mathlib/Data/Nat/Prime/Defs.html#Nat.exists_prime_and_dvd) q. Since N≥2, such a q exists; no listed prime divides N because it divides the product and would then divide 1. N need not be prime: 2·3·5·7·11·13+1=30031=59·509. The referenced library proof uses factorial+1; this product+1 argument is an alternative requiring separate review/formalisation, not a verbatim source trace.

### Freedom and constraints

The source fixes the theorem, types, assumptions and scope. The model chooses worlds, narrative, medium, examples, pacing and questions; available tools limit immediate rendering, not which ideas may be proposed. New mathematical claims or altered assumptions need their own checking and provenance. Unreviewed or failed claims stay out of accepted learner explanations.

Proposed components are a version-pinned Lean exporter, the shared contracts, one model, an extensible tool interface and a screen renderer. Python orchestration and React/TypeScript are proposed in the development guide, not implemented integrations. No custom theorem prover or model training is required.

## 4. Existing work and resources

**Paperproof** displays changes in Lean goals and hypotheses, including scopes. It is a close visual baseline. The proposed contribution is generative, user-directed composition of explanations and representations; proof visualisation itself is already established. [Project](https://github.com/Paper-Proof/paperproof).

**ProofWidgets4** provides Lean UI widgets and is a possible integration route to investigate, not an installed dependency. [Project](https://github.com/leanprover-community/ProofWidgets4).

**LeanTutor** combines formalisation/checking, next-step assistance and natural-language feedback. It is a tutoring comparison; our input already exists in Lean and our emphasis is explanation authoring. Authors' feature descriptions are not independent evidence of reliability. [System](https://leantutor.org/), [paper](https://arxiv.org/abs/2506.08321).

**Lean Copilot** addresses constructing proofs through suggestions and proof search, complementary to interpreting supplied proofs. [Repository](https://github.com/lean-dojo/LeanCopilot). **NaturalProver** motivates reference-grounded generation, although citing a reference alone does not ensure valid use. [Paper](https://arxiv.org/abs/2205.12910).

**ProofNet** contains informal proofs and Lean 3 theorem statements, not a ready corpus of Lean 4 proof traces. [Paper](https://arxiv.org/abs/2302.12433). [Statement-autoformalisation evaluation](https://aclanthology.org/2025.emnlp-main.907/) reinforces preserving the intended theorem. [Proof-autoformalisation robustness research](https://arxiv.org/abs/2606.14867) motivates tests involving changed assumptions; its results do not measure this explainer.

Inspect small proofs in [mathlib4](https://github.com/leanprover-community/mathlib4) or a documented Lean teaching collection for the pilot. Check licences before copying. OpenAI's [formal artifacts](https://github.com/openai/math) are a later challenge set: select a local lemma or small proof region with a domain expert rather than promise an explanation of a whole advanced paper.

This is a focused background review, not an exhaustive survey or a claim of historical novelty.

## 5. Evaluation: understanding and faithfulness

Measure formal checking, explanation fidelity and human understanding separately. A checked source does not certify generated prose or a visual metaphor.

**Technical pilot:** four proof families × two learner briefs × three independent starts = **24 search runs**. Freeze source context, required reference IDs, model/version, prompts per brief, tool versions and generation, revision and repair budgets. Retain and assess initial drafts and every revision; compare initial and final assessments. Include malformed/missing output as failure and retain schema repairs separately. Review correspondence, unsupported claims, learner suitability and limits, and report renderability/tool gaps separately from mathematical fidelity. Log chosen worlds, all drafts, latency and usage. Do not require the four demonstration worlds, four different worlds or diversity at the expense of fit.

**Learner pilot:** target **12 consenting learners**, subject to recruitment. Freeze four distinct proof tasks, reviewed explanations, selection rules, task-specific prerequisite notes and an answer rubric. Each learner encounters each task once: two reviewed source-linked text explanations and two AI-chosen explanations, counterbalanced by proof/condition assignment and order. Use the same prerequisites in both conditions and fixed time budgets; record prior knowledge. Score assumptions, a central inference and transfer **0–2 each**, total 0–6. Score anonymised responses without condition labels and second-score a subset. Report actual n, participant-paired and proof-level results, time, missing data and disagreements. This tests complete explanations; static-versus-interactive versions of the same world are a later ablation. A small pilot cannot establish general proof-learning gains. Without sufficient recruitment, leave learner effectiveness unanswered.

**Faithfulness:** expert reviewers assess domains, quantifiers, assumptions, branch scopes, source links and the meaning of visual transformations. Count unsupported claims, omitted conditions and unsupported cases. Have a second reviewer assess a subset and document disagreements.

**Understanding:** ask users to reconstruct a key step, identify its necessary assumption, predict the next goal or apply the idea to a related problem. Score answers with an expert rubric. Confidence, aesthetics and preference are separate observations.

**Creative support:** users author an explanation for an audience. Record chosen/rejected variants, substantive edits, supported interactions and perceived control. Ask whether the representation helped express an idea; assess the mathematical quality of the final authored explanations.

Preserve proof/project revisions, licences/attribution, manual annotations, learner briefs, prompts, model/settings, proposals/mappings, render plans/tool requests, failures, review/repair results, timing and usage. Keep accepted explanations for exact replay and disclose cached/manual fallbacks; do not count them as successful live generation. Report opaque steps, unsupported rendering and AI assistance. No proposal count or recruitment target is collected data.

## 6. Course fit and expansions

The assignment requires a creative support tool combining systems with a generative component, for 2–4 people. Here the creative activity is human design and exploration of explanations. Discuss that fit with teaching staff; approval is not assumed.

The supplied description requires background research, implementation and example outputs, evaluation/reflection, AI-use disclosure, and a runnable repository with development history, milestones and task allocation. These remain the deliverables. [Shneiderman's creativity-support paper](https://doi.org/10.1145/1323688.1323689) provides broader design context.

The reviewed lectures still contribute: conditional generation supports audience-aware explanations (*Probabilistic Generative Modelling*, p. 62); novelty and value motivate useful alternatives (*Welcome*, p. 55); tree-based search and human evaluation suggest later exploration of explanation proposals (*Evolutionary Algorithms*, pp. 10–13, 48, 54). Dense-network preference prediction and convolutional handwriting input remain optional future work.

After the first prototype:

- Extend tools in response to retained capability requests and support progressive disclosure.
- Add suitable tangible pieces using the same object/mapping identities, then study whether embodiment affects understanding.
- Explain a bounded region of an advanced AI-produced proof with a domain expert.
- Explore altered assumptions, another proof or a proposed lemma, treating each as new mathematics requiring separate validation.

## 7. Immediate plan and dates

The supplied schedule lists proposal slides on **26 October 2026**, presentations on **28 and 30 October**, demo/results slides on **7 December**, presentations on **9 and 11 December**, and the final report on **23 December at 23:59**. The live portal has not been checked. No slide count or talk duration was specified. Project-stage weights are distinct from the project's 60% contribution to the course grade.

Follow the [six-week delivery schedule](development-guide.md#5-six-week-delivery-schedule): **26 October–1 November**, source/context spike; **2–8 November**, general tools and fixture mappings; **9–15 November**, generated explanations/replay; **16–22 November**, four-family/task review after the first-path gate; **23–29 November**, technical and learner pilots; **30 November–6 December**, fixes and demo preparation for **7 December**. Preserve the December presentation, report and final-check buffer. A owns proof context and mathematical review; B owns planning/rendering; both review mappings and evaluate.

Remaining prerequisites are corpus/permissions, a pinned toolchain, model access/budget and recruitment. Screen interaction is the first scope. Tangible hardware and whole frontier research papers remain future work. No local proof verification, course submission or experimental result is claimed.
