# Development roadmap: grounded proof explanations

Planning baseline: 25 October 2026. This guide proposes implementation work; the repository currently contains research and presentation material, with no Lean setup, exporter, model integration or application. All module paths, interfaces and stack choices below are proposed and untested locally. Dates follow the supplied course schedule, not a verified submission portal.

## 1. Build this first

Deliver a complete path for **two existing Lean 4 proofs**: select a proof, inspect its statement and assumptions, generate a source-linked explanation, manipulate supported screen objects, and replay the saved result. The proposed initial selections are `Nat.left_distrib` (induction, local scope and rewriting) and `List.reverse_reverse` (unfolding and a helper rewrite), both located in the official Lean core v4.24.0 sources. Local builds, axiom review and usable trace exports are still required. Pin the exact source revision and toolchain before accepting either selection. Target six proofs only after both work; candidate additions are `Nat.right_distrib`, `Nat.mul_assoc`, `List.reverse_append` and `List.append_assoc`, subject to export coverage and task difficulty.

The creative activity is composing explanations: users choose an audience, request another representation, rearrange objects and retain or edit an explanation. Tangible pieces, advanced research proofs and new-theorem discovery are later work.

## 2. Where our work surrounds the neural model

The presentation's pretrained neural-model schematic represents an existing model accessed through an adapter. Reuse its weights; neither add neurons nor train a network from scratch.

Our contribution surrounds that model:

1. **Proof-context adapter:** supply a bounded record of the checked theorem, expressions, assumptions, scopes and supported events.
2. **Block catalogue:** define mathematical meanings, permitted operations and available visual representations.
3. **Scene planner:** prompt the model with that context, catalogue and audience request; receive a typed scene plan.
4. **Validator:** reject unsupported references or operations before display.
5. **Interactive renderer:** turn accepted plans into deterministic screen objects and record user choices.

Generation remains useful through grouping, examples, pacing and representation choices. Mathematical constraints restrict those choices. A physical-style rectangle or container is an interpretation with stated conditions, not a general proof mechanism. Numeric examples must remain labelled instances.

## 3. Proposed stack and module contracts

Use a version-pinned Lean exporter, Python orchestration with FastAPI and Pydantic records, and React with TypeScript/SVG for the screen interface. These are implementation selections to test, not verified integrations. [FastAPI's documentation](https://fastapi.tiangolo.com/) describes its Python type-based API approach; [React's guide](https://react.dev/learn) covers components, events and shared state. Keep local JSON files initially; a database is unnecessary for this prototype.

### Formal input and extraction

Proposed `lean/` owns source integration and export. Spike direct access to Lean's elaboration metadata first; inspect an existing integration such as ProofWidgets4 only if it reduces the work. Lean's [pipeline documentation](https://lean-lang.org/doc/reference/latest/Elaboration-and-Compilation/) distinguishes syntax, elaboration metadata and kernel checking. Regex may route exported labels to candidate blocks; it must not parse mathematical meaning.

Select sources with inspectable reasoning, record licences/attribution, pin source commit, Lean toolchain and dependencies, and build the selected declarations. Inspect their axiom dependencies and intended statements following [Lean's validation guidance](https://lean-lang.org/doc/reference/latest/ValidatingProofs/). Reject admitted gaps from the study corpus; document any other trust assumptions. Preserve source tactic text separately from proof terms and exported events. An automated tactic may remain one opaque event.

### Shared data boundary

Proposed `schemas/` defines versioned JSON contracts; Python validates them at runtime and TypeScript consumes matching types. Reject unknown versions and fields rather than silently guessing.

**`ProofRecord`** contains `schemaVersion`, `proofId`, source revision/hash, toolchain/dependency pins, declaration name, source span, attribution, verification evidence, theorem expression ID, and maps of expressions, scopes and events. Expressions carry IDs, Lean types, binder structure, domain and display text. Scopes list their parent and local hypotheses; events identify before/after goals, active scope and source span. IDs remain stable within an immutable export. Missing metadata is explicitly unsupported, never reconstructed from pretty-printed text.

**`BlockSpec`** contains `kind`, typed input slots, preconditions, permitted actions, renderer name and semantic invariant. Initially implement expression tiles, assumption regions and a natural-number grid instance. Source-linked proof-state transitions provide the derivation view; dragging or separating grid groups changes layout only. Check natural-number parameters, zero cases, tile count and labels. The grid is supplementary numeric intuition, not the induction derivation or a universal proof. Add other block types only when a selected proof and validation rule justify them.

**`ScenePlan`** contains `schemaVersion`, `proofId`, `proofHash`, `catalogueVersion`, nodes and captions. Each node specifies a unique ID, catalogue kind, scope, expression/event references, layout and allowed actions. Captions have source references and a provenance label: source explanation, illustrative example or separately checked expansion.

An illustrative scene fragment, not an exported or validated result:

```json
{
  "schemaVersion": "scene.v1",
  "proofId": "illustrative-equality",
  "proofHash": "PLACEHOLDER",
  "catalogueVersion": "blocks.v1",
  "nodes": [{
    "id": "tile-1",
    "kind": "expression",
    "scopeId": "root",
    "expressionId": "goal-0",
    "eventId": "event-0",
    "layout": {"x": 40, "y": 40},
    "allowedActions": ["move", "inspect"]
  }],
  "captions": []
}
```

The placeholder hash and references deliberately cannot pass validation without a matching proof fixture. Inspection shows the source expression; dragging changes layout only.

### Processing and display

Proposed interfaces, to implement rather than commands available today:

- `export_proof(selection) -> ProofRecord`: Lean boundary; selection names a pinned project and declaration.
- `load_proof(proofId) -> ProofRecord`: Python loads an immutable export from proposed `corpus/` and verifies its hash.
- `plan_scene(proof, catalogue, request) -> ScenePlan`: proposed `backend/planner.py` calls one configured pretrained model through a provider adapter.
- `validate_scene(proof, catalogue, scene) -> ValidationReport`: proposed `backend/validator.py` returns acceptance plus errors with code, JSON path and source reference.
- `render(scene, proof, catalogue)`: proposed `frontend/` renders accepted data; it never executes generated code.

The backend owns acceptance. Return either an accepted scene or explicit failure; the frontend cannot approve a rejected plan. User actions produce versioned interaction records containing scene/node IDs, action, parameters and timestamp. Layout moves are local; semantic operations require catalogue checks and a supported proof event. Requesting another explanation starts a new logged plan.

Validation checks schema, source hash, reference existence, type compatibility, branch scope and permitted transformations. Compare domain and quantifier/binder references against the exported theorem; reject replacing a universal statement with an example or using a branch hypothesis outside its scope. These checks cover structured content. They do not certify unrestricted prose, analogies or omitted explanatory conditions: review those separately. Newly invented intermediate claims require Lean checking or exclusion.

## 4. First vertical slice and failure handling

Work in this order, producing a reviewable artifact at each gate:

1. **Choose audience and sources.** Deliver two pinned proof selections with permissions, intended statements and verification records. Done when both build and their reasoning can be explained manually.
2. **Prove extraction feasibility.** Deliver two `ProofRecord` fixtures with source locations, scopes and before/after goals. Done when a reviewer can trace every exported event back to its source. Time-box the integration spike to week one.
3. **Render without generation.** Deliver a hand-authored fixture scene for each proof. Done when selection, source inspection and dragging work, and layout changes preserve mathematical meaning.
4. **Add bounded generation.** Deliver model-produced plans using the same contracts. Done when both proofs support an audience request and a useful alternative, while deliberately invalid references/scopes are rejected.
5. **Replay the whole path.** Deliver saved accepted runs and startup instructions tested on another team member's machine. Done when scenes replay without a live model call and provenance remains visible.

If live extraction fails, use cached exports generated from the pinned projects. If obtaining metadata needs manual annotation, label every annotation and review it against the checked source; do not call it automatic extraction. Freeze unsupported events instead of inventing substeps.

Cap each planning request at one initial generation plus one repair using structured validation errors, within a configured timeout/token budget. On repeated failure, show a reviewed cached scene or fixed proof-state view and disclose the fallback. Timeouts, access failures and exhausted budgets follow the same path. Save rejected attempts; do not quietly count fallback output as successful generation.

## 5. Six-week delivery schedule

Treat these checkpoints as adjustable allocations within the supplied deadlines.

- **Week 1, 25 October–1 November:** finish proposal slides for **26 October**, prepare the 28/30 October presentations, choose audience/proofs and run the extraction spike. Deliver two pinned proof records or an explicitly documented cached/manual fallback. Exit: formal input is usable; freeze contract v1.
- **Week 2, 2–8 November:** implement the minimum catalogue, validator and fixture renderer in parallel. Deliver both manually authored interactive scenes. Exit: source inspection and movement work; wrong IDs, types and scopes fail visibly.
- **Week 3, 9–15 November:** connect the pretrained model, bounded repair and run logging. Deliver the first generated end-to-end slice for both proofs. Exit: accepted output renders, rejected output cannot render, and offline fallback replays.
- **Week 4, 16–22 November:** target six usable proofs and four learner tasks. Freeze the source corpus, prompts, settings and expert-reviewed scoring rubric after a procedure trial. Exit: domain, quantifier, zero/boundary cases and opaque steps are covered; task difficulty and the counterbalancing procedure are reviewed.
- **Week 5, 23–29 November:** run the 36-plan technical comparison below and a learner pilot targeting twelve consenting students, subject to recruitment. Deliver raw attempts, validation and expert scores, actual recruitment and scored task responses. Exit: separate fidelity, understanding and preference; document failures, missing data and scoring disagreements.
- **Week 6, 30 November–6 December; submission checkpoint 7 December:** fix blocking issues, freeze demo inputs and prepare demo/results slides. Deliver a live walkthrough plus replay backup. Exit: another member can run it; slides distinguish implemented behaviour, pilot observations and future work.

For the **9/11 December** presentations, retain a frozen demo. From **8–16 December**, analyse the available evidence and draft the report. Use **17–22 December** for reproducibility, attribution, AI-use disclosure and report review; reserve **23 December** for final checks before **23:59**. Do not schedule new features into this buffer or claim submission without confirmation.

## 6. Ownership, evaluation and scope cuts

Assign responsibilities rather than inventing team members: formal-source/export owner; contracts/model/validation owner; renderer/interaction owner; evaluation/reproducibility owner. For two people, combine formal source with validation, and model orchestration with rendering; share evaluation and cross-review mathematical captions. Freeze shared contracts before parallel implementation. Extraction reliability blocks grounding; model access/budget blocks generation; reviewed tasks and consenting recruitment block a human study. Resolve those dependencies early.

**Technical comparison:** freeze six usable proofs and one audience request. Both conditions receive the same source, a minimal source-linked index of every expression, scope and event ID required by the output schema, the schema itself and block catalogue. The shared index supplies identifiers and source anchors, without inferred types, scope relationships or event context. Condition A uses that input; B additionally receives typed goals, local hypotheses, scope relationships and supported event context. Both can form every required reference without guessing IDs. Hold the model/version, request, catalogue and output/repair budgets fixed; log the extra input tokens rather than claim equal input lengths. Three independent runs per proof/condition produce **36 raw plans**, 18 per condition. Score every raw output; malformed or missing output is failure. Report first-pass acceptance /18, expert unsupported claims per output, repaired acceptance /18, coverage, latency and usage. Keep repair attempts separate. Pair observations by proof; second-review a subset and document disagreements. These tests measure the added structured context, not learner understanding.

**Learner pilot:** target twelve consenting students with basic proof/induction knowledge; recruitment is pending. Freeze four distinct proofs and expert-reviewed explanations. Each learner sees each proof once: two static scenes with captions/source notes and two interactive versions of the same available content. Counterbalance proof assignment and order; use fixed task time budgets and a 30–40 minute session target. Record prior proof/Lean experience. Score each response 0–6: domain/assumptions, justification of a selected inference and one transfer question, each 0–2 with fixed answer anchors. Twelve complete participants yield 48 proof responses. Score anonymised answers without condition labels and second-score a subset. Report actual n, paired participant scores, proof-level results, time and missing data; preference and authoring choices are separate observations. This pilot cannot establish general learning gains. Without sufficient recruitment, report technical/expert evidence and leave the learner question unanswered.

Proposed `runs/` records source/export hashes, catalogue/schema versions, prompts, provider/model identifier, exposed settings, raw outputs, validation/repair results, timing, usage and interaction traces. Exclude credentials and identifying participant data. Save accepted scenes for exact replay; stochastic regeneration need not reproduce them. Preserve source licences, authorship, manual annotations and AI assistance in the final repository/report.

If time runs short, cut tangible hardware, advanced proofs, extra representations and corpus growth first; then reduce study conditions. Preserve the two-proof path, source links, validation, one meaningful manipulation, bounded fallback and honest evaluation. Tangible pieces can later reuse block IDs and invariants, with sensing and physical interaction treated as a separate project stage.
