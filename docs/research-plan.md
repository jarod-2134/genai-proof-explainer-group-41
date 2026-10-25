# Research plan: from Lean proofs to human understanding

Updated 25 October 2026. The chosen direction is existing Lean proofs, explained and visualised by GenAI through reusable building blocks. Start with manipulable screen objects; tangible pieces are a longer-term goal. This is a proposal, not an implemented or evaluated system.

## 1. The research opportunity

A formal proof can establish a theorem without making its central idea accessible to a reader. We want to help humans inspect that reasoning, construct explanations and explore what its assumptions permit.

The input will be **existing Lean 4 proofs**, including human-written and AI-produced proofs. This gives the explainer an explicit formal source while leaving substantial questions about explanation and visual meaning.

OpenAI's [6 October 2026 mathematics release](https://openai.com/index/sharing-ai-progress-in-mathematics/) shares Lean formalizations and discusses improving mathematical exposition and human understanding. Its [math repository](https://github.com/openai/math) contains artifacts at different stages of verification; not every manuscript has a formalization. These are potential later case studies, not a ready student-level corpus. No proof from that collection has been built or checked locally for this project.

**Primary research question:** Can a generative model composing source-linked explanatory building blocks help humans understand and explain existing Lean proofs better than text explanations or a fixed proof visualisation?

**Supporting questions:** Which constraints preserve faithfulness without removing useful expressive choices? Do users understand assumptions and strategy, or merely find the presentation convincing? Can one representation eventually support both screen-based and tangible interaction?

Helping humans develop new mathematics is the long-term ambition. The first study measures understanding, explanation authoring and bounded transfer; it cannot establish improved mathematical discovery.

## 2. Structure guides the model; the model composes the explanation

Use three layers:

1. **Formal proof:** Lean declarations, types, goals, hypotheses, proof terms and available tactic-state information. Preserve scopes, dependencies and the exact theorem.
2. **Building blocks:** typed descriptions of mathematical objects and operations, plus reusable visual forms.
3. **Generative composition:** the model chooses grouping, representations, examples and pedagogical emphasis, responding to the user's questions. The user can change, reject or retain those choices.

Fix what the pieces mean, while leaving the model freedom over how to assemble an explanation. A catalogue that permits only one predetermined animation would leave little generative exploration to study.

### The role of regex

Regex can classify exported labels and help route familiar patterns to candidate blocks. A rewrite-related event might suggest an equality-substitution block; an induction event might suggest base and successor views.

The mathematical interpretation must come from Lean's elaborated information, rather than a tactic keyword alone. Lean's [processing pipeline](https://lean-lang.org/doc/reference/latest/Elaboration-and-Compilation/) includes parsing, elaboration and kernel checking. Its info trees store source-related metadata including proof states, providing a basis for an exporter whose exact interface needs a feasibility spike.

An output grammar can check syntax. Additional semantic checks must establish that referenced objects exist, types and scopes match, and an operation corresponds to its claimed proof event. Regex is therefore a supporting component, not a substitute for Lean's parser or mathematical checking.

### Candidate vocabulary

- **Object:** a term or finite collection with a type and a connection to the formal source.
- **Assumption:** a hypothesis and its scope.
- **Transformation:** before/after expressions linked to an equality or proof event.
- **Branch:** local goals and assumptions introduced by cases or induction.
- **Construction:** a witness or another object supplied by the proof.
- **Composition:** an arrangement connecting supported steps to the conclusion.

Implement only the blocks required by the first proofs. Tiles, containers, linked expressions and nested regions are possible visual forms, not universal pictures of mathematics. The same block identities could later map to tangible pieces or printed cards. Physical layout does not itself establish a theorem. Hardware, sensing and tracking remain outside the first prototype.

## 3. A feasible first prototype

Select **4–6 existing short proofs** about natural numbers or finite collections, starting with two representative cases. Prefer inspectable tactic proofs before large automated derivations. Pin the source commit, Lean toolchain and dependency revisions; check permissions and preserve attribution.

Build the source project, record the theorem and definitions, inspect axiom dependencies and exclude admitted gaps from the main study. Lean's [proof-validation guidance](https://lean-lang.org/doc/reference/latest/ValidatingProofs/) explains why a successful build alone does not settle every trust question, including incomplete dependencies and the intended meaning of a statement. Record the checks actually performed.

### Export, compose, validate, render

Export a compact record of theorem identity, types, local hypotheses, before/after goals for supported events, source locations and referenced declarations. Keep the source tactic script distinct from the resulting proof term.

Not every tactic exposes a readable series of conceptual substeps: automation such as `simp` may compress substantial reasoning. A newly generated intermediate derivation needs separate checking and an “explanatory expansion” label. It is not a recovered internal thought process of the original AI or necessarily the source author's strategy.

Give one pretrained model the relevant proof record, a small block catalogue and an audience request. Ask for a structured scene plan containing source references, mathematical content, text and presentation choices. Validate that plan, then render it deterministically. Begin with a finite scene format rather than arbitrary generated application code.

Structural validation catches missing IDs, invalid operations and out-of-scope references; it cannot certify every analogy or sentence. Expert review and human evaluation remain necessary. The user can select a step, ask why it is allowed, request another representation, manipulate supported objects and edit the resulting explanation.

The first technical gate is obtaining reliable exports from two proofs. If live integration is too expensive, pre-export and cache a fixed corpus, disclosing manual annotations and limitations. No Lean installation, model integration or interface has been created during this planning update.

### Candidate demonstration

Consider distributivity over natural numbers: `a * (b + c) = a*b + a*c`. A rectangle of a rows and b+c columns can split into two regions. Users could separate and recombine screen objects; tangible tiles could later support the same interaction.

The interpretation must state the domain and handle zero-sized cases. Numeric configurations illustrate instances, not the universal theorem. If the chosen Lean proof uses induction, explain its base and successor arguments. A rectangle argument may be an additional intuition or a different proof idea; do not label it as the original Lean derivation. This is a candidate design, not a selected or locally checked theorem.

### Freedom and constraints

The source fixes the theorem, types, assumptions and scope. The model can choose grouping, detail, supported representations, examples, pacing and questions. New mathematical claims or altered assumptions belong in a separately labelled exploration and need their own checking.

Proposed components are a version-pinned Lean exporter, a compact proof representation, one model, an explanation/scene format and a screen renderer. Python can support orchestration and experiments; choose the interface framework after testing the interaction. No custom theorem prover or model training is required.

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

Use staged comparisons:

1. **Text:** an LLM receives Lean source and theorem context and returns text.
2. **Fixed view:** a proof-state/dependency view with a fixed explanation template.
3. **Structured generative text:** the LLM receives the exported record without manipulable visuals.
4. **Generative composition:** the same record plus the block vocabulary and interactive renderer.

The third condition separates improved grounding from visual composition. Hold model/settings and mathematical context constant where applicable. If four user-study conditions are excessive, run technical ablations first, then compare two principal conditions in a counterbalanced pilot with matched proofs.

**Faithfulness:** expert reviewers assess domains, quantifiers, assumptions, branch scopes, source links and the meaning of visual transformations. Count unsupported claims, omitted conditions and unsupported cases. Have a second reviewer assess a subset and document disagreements.

**Understanding:** ask users to reconstruct a key step, identify its necessary assumption, predict the next goal or apply the idea to a related problem. Score answers with an expert rubric. Confidence, aesthetics and preference are separate observations.

**Creative support:** users author an explanation for an audience. Record chosen/rejected variants, substantive edits, representation manipulations and perceived control. Interview users about whether the blocks helped express an idea; assess the mathematical quality of the final authored explanations.

Start with six development examples or fewer. Roughly 12–24 short proofs and 6–10 consenting users are possible later targets, not requirements or collected data. Keep theorem families and variants in one split. Preserve proof/project revisions, prompts, model/settings, scene plans, failures, timing and usage. Report opaque automated steps and unsupported representations. Small studies support exploratory conclusions, not general learning or discovery claims.

## 6. Course fit and expansions

The assignment requires a creative support tool combining systems with a generative component, for 2–4 people. Here the creative activity is human design and exploration of explanations. Discuss that fit with teaching staff; approval is not assumed.

The supplied description requires background research, implementation and example outputs, evaluation/reflection, AI-use disclosure, and a runnable repository with development history, milestones and task allocation. These remain the deliverables. [Shneiderman's creativity-support paper](https://doi.org/10.1145/1323688.1323689) provides broader design context.

The reviewed lectures still contribute: conditional generation supports audience-aware explanations (*Probabilistic Generative Modelling*, p. 62); novelty and value motivate useful alternatives (*Welcome*, p. 55); tree-based search and human evaluation suggest later exploration of scene plans (*Evolutionary Algorithms*, pp. 10–13, 48, 54). Dense-network preference prediction and convolutional handwriting input remain optional future work.

After the first prototype:

- Extend the representation vocabulary, analogy choices and progressive disclosure.
- Add tangible pieces using the same block identities, then study whether embodiment affects understanding.
- Explain a bounded region of an advanced AI-produced proof with a domain expert.
- Explore altered assumptions, another proof or a proposed lemma, treating each as new mathematics requiring separate validation.

## 7. Immediate plan and dates

The supplied schedule lists proposal slides on **26 October 2026**, presentations on **28 and 30 October**, demo/results slides on **7 December**, presentations on **9 and 11 December**, and the final report on **23 December at 23:59**. The live portal has not been checked. No slide count or talk duration was specified. Project-stage weights are distinct from the project's 60% contribution to the course grade.

Next, agree on the target audience and select two Lean proofs. Test extraction, implement their required blocks, build comparison conditions in November and evaluate before the December demo. Finish the report and reproducibility package by the final deadline.

Outstanding choices are team responsibilities, corpus/permissions, Lean version, model access/budget, frontend and recruitment. Screen interaction is the first scope. Tangible hardware and whole frontier research papers remain future work. No local proof verification, course submission or experimental result is claimed.
