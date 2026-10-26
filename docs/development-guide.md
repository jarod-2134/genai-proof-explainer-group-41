# Development roadmap: grounded proof explanations

Planning baseline: 26 October 2026. This guide proposes implementation work; the repository currently contains research and presentation material, with no Lean setup, exporter, model integration or application. All module paths, interfaces and stack choices below are proposed and untested locally. Dates follow the supplied course schedule, not a verified submission portal.

## 1. Build this first

Deliver a complete path for **two existing Lean 4 proofs**, starting with sets (`Set.compl_union`) and finite counting (`Fintype.exists_ne_map_eq_of_card_lt`): select a proof, inspect its statement and assumptions, request an explanation suited to a learner, inspect its correspondence to the mathematics, use supported interactions, and replay the saved result. Local builds, axiom review and usable context exports are still required. Pin the exact mathlib revision and toolchain before accepting either selection. Add intermediate values and infinitude of primes only after this gate, targeting four proof families for the pilot. The [research plan](research-plan.md#candidate-demonstrations) links the candidate sources and explains the illustrative cases.

The creative activity is composing explanations: the AI chooses a world, narrative and medium that fit both the proof and learner; users request alternatives and retain, reject or edit explanations. The same proof can have several useful explanations. Rings, counters, a park walk or symbolic text are possibilities, not approved world assignments. Tangible pieces, advanced research proofs and new-theorem discovery are later work.

## 2. Where our work surrounds the neural model

The presentation's pretrained neural-model schematic represents an existing model accessed through an adapter. Reuse its weights; neither add neurons nor train a network from scratch.

Our contribution surrounds that model:

1. **Proof-context adapter:** supply a bounded record of the checked theorem, expressions, assumptions, scopes and supported events.
2. **Representation proposal:** ask the model to choose a world, narrative and medium, with explicit correspondence, claims, limits and alternatives for the learner.
3. **Tool planning:** realise that proposal through an extensible general tool interface; request missing capabilities instead of forcing a different metaphor.
4. **Validation and review:** check references, scope and supported operations; review mathematical claims and analogy separately, using formal checks where possible.
5. **Renderer:** turn accepted plans into replayable explanations and record user choices.

The theorem, assumptions and valid central relations stay fixed; explanatory worlds remain open. General drawing, text and interaction tools are capabilities, not a theorem-kind-to-world table or uniform proof display. A physical object or story needs an explicit mathematical correspondence and stated limits. Numeric examples remain labelled instances. A different valid proof strategy may be useful, but needs separate review/formalisation and an explanatory-alternative label rather than a source-trace claim.

## 3. Proposed stack and module contracts

Use a version-pinned Lean exporter, Python orchestration with FastAPI and Pydantic records, and React with TypeScript/SVG for the screen interface. These are implementation selections to test, not verified integrations. [FastAPI's documentation](https://fastapi.tiangolo.com/) describes its Python type-based API approach; [React's guide](https://react.dev/learn) covers components, events and shared state. Keep local JSON files initially; a database is unnecessary for this prototype.

### Formal input and extraction

Proposed `lean/` owns source integration and export. Spike direct access to Lean's elaboration metadata first; inspect an existing integration such as ProofWidgets4 only if it reduces the work. Lean's [pipeline documentation](https://lean-lang.org/doc/reference/latest/Elaboration-and-Compilation/) distinguishes syntax, elaboration metadata and kernel checking. Regex may help find exported labels; it must not parse mathematical meaning or prescribe a world.

Select sources with inspectable reasoning, record licences/attribution, pin source commit, Lean toolchain and dependencies, and build the selected declarations. Inspect their axiom dependencies and intended statements following [Lean's validation guidance](https://lean-lang.org/doc/reference/latest/ValidatingProofs/). Reject admitted gaps from the study corpus; document any other trust assumptions. Preserve source tactic text separately from proof terms and exported events. An automated tactic may remain one opaque event.

### Shared data boundary

Proposed `schemas/` defines versioned JSON contracts; Python validates them at runtime and TypeScript consumes matching types. Reject unknown versions and fields rather than silently guessing.

**`ProofRecord`** contains `schemaVersion`, `proofId`, source revision/hash, toolchain/dependency pins, declaration name, source span, attribution, verification evidence, theorem expression ID, and maps of expressions, scopes and events. Expressions carry IDs, Lean types, binder structure, domain and display text. Scopes list their parent and local hypotheses; events identify before/after goals, active scope and source span. IDs remain stable within an immutable export. Missing metadata is explicitly unsupported, never reconstructed from pretty-printed text.

**`RepresentationProposal`** contains its version/identity, `proofId`, `proofHash`, learner brief, `world` as open text, narrative/medium, correspondence, claims with source references and provenance, limits and alternatives. It records which mathematical relationships the explanation preserves and where the analogy stops. No world enum limits proposals to the demonstration cases. Distinguish source explanation, illustrative instance and separately reviewed alternative argument; record any separate formal-check status.

**`RenderPlan`** links the proposal and proof hash to versioned tool calls, content, source/mapping references and allowed interactions. Start with general shapes, groups, paths, text and inspection/movement operations; define parameters, preconditions and effects for supported tools. A common inspectable envelope does not require a common visual form. Layout moves preserve meaning; semantic actions need their own checks.

**`ToolRequest`** retains the proposal, missing capability, intended operation and required checks when available tools cannot realise an idea. Keep that idea inspectable as a capability gap. Do not silently replace it with an unsuitable template or classify it as mathematically invalid merely because rendering is unsupported.

### Processing and display

Proposed interfaces, to implement rather than commands available today:

- `export_proof(selection) -> ProofRecord`: Lean boundary; selection names a pinned project and declaration.
- `load_proof(proofId) -> ProofRecord`: Python loads an immutable export from proposed `corpus/` and verifies its hash.
- `propose_representation(proof, learnerBrief) -> RepresentationProposal`: proposed `backend/planner.py` calls one configured pretrained model through a provider adapter.
- `plan_render(proposal, tools) -> RenderPlan + ToolRequest[]`: retain missing capabilities alongside the proposed explanation.
- `validate(proof, proposal, plan, tools) -> ValidationReport`: proposed `backend/validator.py` returns reference/action checks, errors and outstanding review requirements.
- `render(plan, proof, proposal, tools)`: proposed `frontend/` renders accepted data; it never executes generated code.

The backend owns acceptance. Distinguish rejected mathematics/references, pending review and unsupported rendering; the frontend cannot approve rejected content. User actions produce versioned records containing proposal/plan/object IDs, action, parameters and timestamp. Source-trace actions require a supported proof event; alternative arguments use their own reviewed justification. Requesting another explanation starts a new logged proposal.

Validation checks schema, source hash, reference existence, type compatibility, branch scope and permitted transformations. Compare domain and quantifier/binder references against the exported theorem; reject replacing a universal statement with an example or using a branch hypothesis outside its scope. These checks cover structured content. Expert review assesses claims, correspondence and omitted conditions; learners assess usefulness. Neither reference checks nor a checked source certify prose or analogy. Review alternative derivations independently and formalise where feasible; disclose their status and exclude unreviewed or failed claims from accepted learner explanations.

## 4. First vertical slice and failure handling

Work in this order, producing a reviewable artifact at each gate:

1. **Choose audience and sources.** Deliver two pinned proof selections with permissions, intended statements and verification records. Done when both build and their reasoning can be explained manually.
2. **Prove extraction feasibility.** Deliver two `ProofRecord` fixtures with source locations, scopes and before/after goals. Done when a reviewer can trace every exported event back to its source. Time-box the integration spike to week one.
3. **Render without generation.** Deliver hand-authored fixture explanations for sets/counting, including two different worlds for the same theorem. Done when source/mapping inspection and a meaningful supported interaction work without changing the mathematics.
4. **Add open representation choice.** Deliver model proposals and supported render plans using the same contracts. Done when learner briefs affect explanation choices, useful alternatives remain possible, invalid references/scopes are rejected and missing tools retain the proposal. No per-family world assignment is required.
5. **Replay the whole path.** Deliver saved accepted runs and startup instructions tested on another team member's machine. Done when explanations replay without a live model call and provenance remains visible. Only then extend to the analysis/prime cases.

If live extraction fails, use cached exports generated from the pinned projects. If obtaining metadata needs manual annotation, label every annotation and review it against the checked source; do not call it automatic extraction. Freeze unsupported events instead of inventing substeps.

Cap each planning request at one initial generation plus one repair using structured validation errors, within a configured timeout/token budget. On repeated failure, show a reviewed cached explanation or source view and disclose the fallback. Timeouts, access failures and exhausted budgets follow the same path. Preserve unsupported proposals and their tool requests; offer a supported alternative with disclosure. Save rejected attempts; do not quietly count fallback output as successful generation.

For semantic improvement, run a bounded propose–assess–revise loop separately from schema repair. Begin with one draft and allow at most two semantic revisions per search run; each draft permits the one schema repair described above. Feedback can change the world, mathematical correspondence, sequence or question, rather than only wording. [ProTeGi](https://aclanthology.org/2023.emnlp-main.494/) and [TextGrad](https://www.nature.com/articles/s41586-025-08661-4) provide related textual-optimisation methods; applying them here is proposed. Freeze the assessment rules and revision budget, retain every draft and keep the best assessed mathematically acceptable candidate. Its recorded fixed-score loss cannot increase when the old best remains an option. This does not ensure a global optimum or understanding for every learner: model criticism is a proxy and local search can stall. Use expert fidelity review and held-out learner questions to assess the chosen explanation. No model-weight training is required for this loop.

## 5. Six-week delivery schedule

Treat these checkpoints as adjustable allocations within the supplied deadlines.

- **Week 1, 26 October–1 November:** finish proposal slides for **26 October**, prepare the 28/30 October presentations, choose learner briefs and run the sets/counting extraction spike. A owns proof context and review; B defines proposal/tool boundaries. Deliver two pinned proof records or a disclosed cached/manual fallback. Exit: statements/assumptions are reviewed and formal input is usable; freeze contract v1.
- **Week 2, 2–8 November:** B implements general scene tools and fixtures; A checks mappings and references. Deliver manually authored sets/counting explanations. Exit: one theorem works in two worlds, source inspection and interaction work, and wrong IDs, types and scopes fail visibly.
- **Week 3, 9–15 November:** B connects the model, bounded repair and logging; both review mappings. Deliver the first generated path for both proofs. Exit: choices use proof and learner brief, accepted output replays, rejected content cannot render and tool gaps preserve proposals.
- **Week 4, 16–22 November:** after the first-path gate, target four proof families spanning sets, counting, analysis and primes, with two learner briefs and four distinct learner tasks. Freeze corpus, prompts, settings and expert-reviewed explanations/rubric after a procedure trial. Exit: domains, assumptions, boundaries, alternative arguments and counterbalancing are reviewed.
- **Week 5, 23–29 November:** run the 24-search-run technical pilot below and a learner pilot targeting twelve consenting students, subject to recruitment. Deliver every draft, validation and expert scores, actual recruitment and scored task responses. Exit: separate fidelity, renderability, understanding and preference; document failures, missing data and scoring disagreements.
- **Week 6, 30 November–6 December; submission checkpoint 7 December:** fix blocking issues, freeze demo inputs and prepare demo/results slides. Deliver a live walkthrough plus replay backup. Exit: another member can run it; slides distinguish implemented behaviour, pilot observations and future work.

For the **9/11 December** presentations, retain a frozen demo. From **8–16 December**, analyse the available evidence and draft the report. Use **17–22 December** for reproducibility, attribution, AI-use disclosure and report review; reserve **23 December** for final checks before **23:59**. Do not schedule new features into this buffer or claim submission without confirmation.

## 6. Ownership, evaluation and scope cuts

For two people, **A owns proof context, source/export evidence and mathematical review; B owns the planner, tool interface and rendering.** Share contract decisions, mapping review, evaluation and reproducibility. Freeze shared contracts before parallel implementation. Extraction reliability blocks grounding; model access/budget blocks generation; reviewed tasks and consenting recruitment block a human study. Resolve those dependencies early.

**Technical pilot:** freeze one proof per family, two learner briefs and a complete source-linked record containing all IDs/context required by the contracts. Hold model/version, prompts per brief, tool versions and generation, revision and repair budgets fixed. Four proof families × two briefs × three independent starts produce **24 search runs**. Retain and assess each initial draft and every revision; the total proposal count depends on the frozen budget. Compare initial and final assessments, include malformed/missing output as failure and log schema repairs separately. Review mathematical correspondence, unsupported claims, learner suitability, limits and alternatives. Report fidelity/review outcomes and renderability/tool gaps separately, plus latency and usage; second-review a subset and document disagreements. Log chosen worlds without demanding the four illustrated worlds, a different world for every family or diversity for its own sake. This pilot assesses feasibility and explanation quality, not learning gains.

**Learner pilot:** target twelve consenting learners; recruitment is pending. Freeze four distinct proof tasks, prerequisite notes, selection rules and expert-reviewed explanations before sessions. Each learner sees each proof once: **two reviewed source-linked text explanations and two AI-chosen explanations**. Counterbalance proof/condition assignment and order; provide the same task-specific prerequisites in both conditions, fixed time budgets and a 30–40 minute session target. Record prior proof/Lean and topic knowledge. Score each response 0–6: assumptions, justification of a selected inference and one transfer question, each 0–2 with fixed answer anchors. Twelve complete participants yield 48 responses. Score anonymised answers without condition labels and second-score a subset. Report actual n, paired participant scores, proof-level results, time and missing data; preference and authoring choices are separate observations. This compares complete explanations; a static-versus-interactive ablation within the same world comes later. The pilot cannot establish general proof-learning gains. Without sufficient recruitment, report technical/expert evidence and leave the learner question unanswered.

Proposed `runs/` records source/export hashes, contract/tool versions, learner briefs, prompts, provider/model identifier, exposed settings, raw proposals, mappings, render plans/tool requests, review/validation/repair results, timing, usage and interaction traces. Exclude credentials and identifying participant data. Save accepted explanations for exact replay; stochastic regeneration need not reproduce them. Preserve source licences, authorship, manual annotations and AI assistance in the final repository/report.

If time runs short, cut tangible hardware, advanced proofs, extra tool implementations and corpus growth first; report any reduction from the pilot targets. Preserve the two-proof path, open representation proposals, source/mapping inspection, validation/review, one meaningful interaction, bounded fallback and honest evaluation. Tangible pieces can later reuse object/mapping identities and invariants, with sensing and physical interaction treated as a separate project stage.
