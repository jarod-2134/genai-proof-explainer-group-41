# Research analysis: explaining mathematical proofs with GenAI

Prepared 25 October 2026 from all seven supplied course PDFs and the primary sources linked below. This is a proposed research design, not an implementation or a report of experimental findings.

## 1. Recommended direction

Build a **proof explanation studio** that helps students or tutors create alternative explanations of an existing mathematical proof. The user controls the explanation, corrects the extracted structure, and chooses which steps need elaboration.

Regex is useful for recognising local patterns: numbered steps, theorem headings, equation delimiters, references, and words such as “assume” or “therefore.” It does not by itself recover the meaning, variable scope, or validity of a general mathematical argument. Treat it as an extraction and tokenisation component rather than a general proof checker. Python's [regex documentation](https://docs.python.org/3/library/re.html) describes its matching facilities; [Lark](https://lark-parser.readthedocs.io/en/latest/) supplies grammar parsing and tree construction when nested syntax is needed.

**Primary research question:** Does a user-correctable, source-linked representation of a proof help people author more faithful and useful explanations than giving the same language model the raw proof?

**Secondary questions:** Where does regex extraction fail? How much correction effort does structure require? Can users explore different explanations without introducing unsupported assumptions?

These are hypotheses to test. A more elaborate parser may add work without improving explanations; that is a meaningful possible result.

## 2. Fit with the actual assignment

The project description requires a creative support tool combining multiple computational systems, with at least one generative system, for a group of 2–4. A pretrained model is allowed; training or fine-tuning is optional. The core combination here is deterministic extraction, an editable proof representation, and generative explanation.

**Creative activity:** authoring and refining mathematical explanations, including choosing examples, deciding which intermediate steps to expand, and adapting the presentation to an audience. A system that only splits text and returns one answer has a weaker creativity-support case. The proposed interaction should let the human compare alternatives, edit, reject, and retain useful explanations. This is a design argument to discuss with teaching staff, not a guarantee of approval.

**Initial persona:** a CS or mathematics student preparing an explanation for a peer who understands definitions but struggles with omitted proof steps. A tutor preparing teaching materials is a second plausible audience; choose one primary audience before the study.

The description asks for background work on existing tools, technical resources and creativity/HCI literature; implementation and example outputs; reflection, limitations and future work; an AI-use declaration; and a repository with commit history, run/use instructions, milestones and task allocation. The final report is the main assessed account of development and testing. Sources: *Research Project Description*, pp. 1–8, especially pp. 2–3 and 6–8.

### Dates and assessment boundaries

The supplied *Research Project* slide 9 lists:

- **26 October 2026:** submit proposal slides; proposal presentations on **28 and 30 October**.
- **7 December:** submit demo/results slides; presentations on **9 and 11 December**.
- **23 December:** final report. The description specifies **23:59**.

These are dates in the supplied documents; the live submission portal has not been checked. No proposal slide count or presentation duration is specified there. The project slide lists assessment weights of 5/15/30/50 across its stages. Separately, *Welcome to Generative AI*, p. 11, says the research project contributes 60% of the course grade; do not interpret every project-stage weight as overall course points.

### What the lecture material contributes

- **Welcome:** novelty and value (p. 55), combinational/exploratory creativity (pp. 81–83). Application: offer useful alternative explanation plans while preserving the argument. Do not claim mathematical discovery or historical novelty.
- **Probabilistic generative modelling:** conditional generation (p. 62) supports conditioning on proof structure and audience. N-grams (pp. 51–61) illustrate generation and its long-range limitations; a Markov baseline is optional and less informative here than a fixed template or raw-proof LLM baseline.
- **Evolutionary algorithms:** tree-based genetic programming (pp. 10–13), competing objectives (pp. 23–36), and human evaluation/fatigue (pp. 48, 54) suggest later exploration of explanation plans. They do not establish mathematical validity.
- **Dense networks:** supervised prediction and held-out evaluation (pp. 11, 16–30) could support a later difficulty/preference predictor if labelled data exists. Training one is unnecessary for the first prototype.
- **Convolutional networks:** the image-processing material offers a possible future route for image inputs. Handwriting/OCR would add recognition errors and should stay outside the first typed-proof study.

The *Research Project* slides 5–8 distinguish productivity and creativity support, including tools that help users learn. [Shneiderman's creativity-support paper](https://doi.org/10.1145/1323688.1323689) provides the broader design context. Our proposed contribution is human exploration of explanations; parser accuracy alone cannot demonstrate creativity support.

## 3. Existing work and the proposed contribution

This is an initial focused literature review, sufficient to shape the proposal. It is not an exhaustive survey or evidence that the idea is novel.

**LeanTutor.** This is a close existing comparison: it combines autoformalisation/proof checking, next-step help and natural-language feedback for student proofs. Its authors describe an interface exposing interpretations and ambiguity. Our project could study a smaller, source-linked explanation-authoring workflow with editable extraction, rather than claim to introduce proof tutoring. A reimplementation or focused comparison is allowed by the assignment. The authors' feature descriptions are not independent evidence of reliability. [Authors' system](https://leantutor.org/), [paper, revised March 2026](https://arxiv.org/abs/2506.08321).

**Paperproof.** Visualises how hypotheses and goals change in Lean tactic proofs, including variable scopes. This is a useful non-generative interface reference for making dependencies visible. Its input is a formal Lean proof; our initial input would be informal typed mathematics. [Authors' repository](https://github.com/Paper-Proof/paperproof).

**NaturalProver (2022).** Generates proof steps or full natural-language proofs conditioned on mathematical references. Its intended activity is proof construction. It motivates grounding generation in supplied material, but does not establish faithful explanation of an arbitrary submitted proof. Our proposed focus is explanation authoring with source links and human correction, using an existing proof as the object of work. [Paper](https://arxiv.org/abs/2205.12910).

**Lean Copilot.** Supports Lean users with tactic/premise suggestions and proof search. It is a useful example of human interaction with generative and formal systems. Lean requires formal input and substantial tooling; presenting informal mathematics to beginners is a different interaction problem. An optional later adapter could explain existing Lean proof states rather than reimplementing a prover. [Authors' project](https://github.com/lean-dojo/LeanCopilot), [paper](https://arxiv.org/abs/2404.12534).

**ProofNet (2023).** Provides 371 examples with informal statements/proofs and formal theorem statements in Lean 3. It is a resource for inspecting mathematical language and selecting candidate tasks. It does **not** supply a checked formal proof for every informal proof. The subject mix is also broader and harder than the proposed first corpus. [Paper](https://arxiv.org/abs/2302.12433).

**Reliable Evaluation and Benchmarks for Statement Autoformalization (2025).** Introduces evaluation resources including a corrected ProofNet variant. It reinforces that matching an intended mathematical statement needs evaluation beyond mere acceptance by a formal tool. This concerns statement formalisation, rather than the proposed explanation-authoring task. [ACL paper](https://aclanthology.org/2025.emnlp-main.907/).

**Robustness of proof autoformalisation (2026 preprint).** Studies paraphrases and local changes to informal proofs and finds faithfulness problems. This motivates testing whether our explainer preserves altered assumptions or silently reconstructs a familiar proof. These are findings about the studied models/task, not measured performance of our proposed tool. [Preprint, revised 16 October 2026](https://arxiv.org/abs/2606.14867).

**Essential baselines for our task:** a fixed step template, the same LLM given raw text, and the same LLM given extracted structure. General chat is an accessible comparison; formal proof assistants address a different, complementary need. The research value can come from a careful comparison and documented failure modes even without a new model or algorithm.

For the interaction study, [Dilling and Herrmann's exploratory mathematics-education study](https://www.frontiersin.org/journals/artificial-intelligence/articles/10.3389/frai.2024.1460337/full) provides a related example of analysing users' prompts and proof-related interactions. It motivates observing actual behaviour, without establishing that our interface will improve learning.

## 4. A feasible first system

### Input and representation

Start with typed proofs in elementary number theory: parity, divisibility, and short direct arguments. This is a pilot domain for a general-proof tool, not a restriction of the long-term idea to regex mathematics. Begin with plain text and a documented subset of inline LaTeX. Exclude PDF ingestion, handwriting, full LaTeX documents and arbitrary macros initially.

Preserve the original input unchanged. Regex proposes segments and tokens. A grammar parser handles the supported nested mathematical expressions. Prose that cannot be parsed remains visible as prose, with an explicit unresolved status. Neither punctuation nor the word “therefore” proves a logical dependency.

Each proposed proof step should record:

- A stable step ID and exact source span.
- The original claim/formula and its proposed role: assumption, definition, intermediate claim, or conclusion.
- Variables, stated domains, and local assumptions where recoverable.
- Explicit references and separately labelled inferred dependencies.
- Parse status and user-review status. Optional mathematical checks have a separate result and stated scope.

An LLM may propose annotations for prose, but those annotations remain suggestions until reviewed. The user can merge/split steps or correct assumptions and references. Do not let generated explanations overwrite the source proof.

### Explanation workflow

1. Paste a proof and inspect the proposed segmentation.
2. Correct uncertain assumptions, step boundaries or references.
3. Select a step and request an explanation at a chosen level, such as a short intuition or a detailed algebraic expansion.
4. Compare alternatives, edit them, and retain a version. Mark generated examples and added intermediate reasoning separately from source content.
5. Inspect source links and warnings about unresolved gaps before exporting the authored explanation.

Use one pretrained model first, with structured output containing explanation text and source-step IDs. A deterministic validator can reject nonexistent IDs and malformed fields. It cannot establish that every sentence follows from its cited steps. Expert review, targeted checks, or a formal backend are still needed for that claim.

Python is encouraged by the brief. Start with standard-library `re`, simple records, and a small interface such as Streamlit or Gradio; select one when implementation starts. Add Lark when the expression grammar warrants it. No dependencies, model downloads or paid model calls have been set up yet. Benchmark one available model before selecting an exact model/version and cost budget.

### Concrete example for the proposal

Original proof: “Let n be an even integer. Then n = 2k for some integer k. Thus n² = 4k² = 2(2k²). Since 2k² is an integer, n² is even.”

The explainer can expand why the final sentence satisfies the definition of evenness and connect it to the step that introduced integer k. A useful alternative introduces a small numeric example, clearly labelled as illustration. A numeric example alone does not prove the general claim.

A failure case changes the premise to “any integer n” and chooses k = n/2 without showing k is an integer. The tool should preserve that input and expose the gap. An explanation that silently restores “even integer n” changes the proof and fails the faithfulness test. These examples are hand-written illustrations, not outputs from a working system.

### Checking and trust boundaries

Use distinct labels: **extracted**, **human-reviewed**, **checked within a stated formal fragment**, and **unresolved**. A parser succeeding is never a proof-validity label. A single graph of dependencies may also need explicit subproof/assumption scopes to represent contradiction, cases or induction faithfully.

Optional checks can cover a documented fragment, such as selected algebraic identities or a small natural-deduction calculus. They must respect domains, assumptions and side conditions. Adding a symbolic algebra library alone does not validate a whole proof. For stronger formal checking, use an existing system such as [Lean](https://lean-lang.org/theorem_proving_in_lean4/). Even a Lean-accepted proof requires checking that the formal statement and assumptions match the original and that no admitted gaps were used. The natural-language explanation remains a separate object to evaluate.

## 5. Evaluation that answers the research question

Proposed scale: start with **6 development proofs**, then expand to approximately **24–40 expert-reviewed short proofs** if feasible. Include valid proofs, deliberate gaps, ambiguous segmentation, variable renaming and harmless paraphrases. These are planning targets, not course requirements or collected data.

Separate development and held-out sets by theorem/proof family; keep paraphrases and mutations with their parent family to prevent leakage. Record origin, permission/licence, annotations, and expert decisions. Prefer team-authored examples for the first pilot; check dataset terms before copying external text. Public benchmarks may have appeared in model training, so they do not by themselves establish generalisation.

Compare:

1. **Fixed template:** a non-generative reference for explaining the step structure.
2. **Raw-proof LLM:** original proof plus the same explanation request.
3. **Regex/extraction LLM:** original proof plus automatically extracted structure.
4. **User-corrected structure LLM:** the interactive version, with correction time recorded.

If manually curated structure is supplied by researchers, report it as an oracle condition rather than automatic parser performance. Keep the original proof available in all LLM conditions. Hold model/version, audience instruction, generation budget and settings constant where possible. Log prompts, input hashes, schema/parser version, raw responses, retries, failures, timing and usage; do not quietly discard failed cases.

**Technical measures:** boundary/span precision and recall; correctness of explicit references; coverage and unresolved cases; missing or invented assumptions; changes to claims or quantifiers; source-ID validity. Report extraction quality separately from explanation quality.

**Explanation measures:** blinded mathematics reviewers score correctness, faithfulness, completeness and audience suitability using a fixed rubric. Have a second reviewer assess at least a subset, report agreement and adjudicate disagreements. Judge unsupported claims directly rather than relying on surface similarity or an LLM judge alone.

**Creative-support study:** ask roughly 6–10 consenting target users, if available, to author an explanation for a peer. Counterbalance the order of raw versus interactive conditions and use matched proofs. Record correction effort, retained/rejected variants, substantive user edits and perceived control. Assess whether alternative explanations help users express a chosen pedagogical intention; variety or satisfaction alone is not evidence of creativity or correctness. Pair brief ratings with interviews and examples of authored changes.

An optional short transfer question can explore understanding, but a small pilot does not establish general learning gains. Analyse condition differences per proof and per participant, with distributions and uncertainty rather than treating every generated sentence as an independent sample. Include failure cases and costs alongside successes.

## 6. Expansions, in a useful order

**Early extension: adaptive detail and counterfactual exploration.** Let users expand a missing algebraic step, ask why an assumption matters, or compare proof explanations for different audiences. Keep changes to the theorem explicit. Test whether these controls improve authoring, rather than measuring only output length.

**Next: dependency and scope views.** Show which assumptions each step uses, allow local questions and support cases/induction. Requires better structure extraction and human correction. This directly supports exploration but must expose uncertain links.

**Next: retrieval from a small trusted library.** Supply definitions and permitted lemmas with exact references. Evaluate whether retrieval improves faithfulness. Reference presence is not proof that its use is valid; begin with a curated library rather than scraping mathematics websites.

**Research alternative: Lean-backed explanations.** Take already formalised proofs and proof states as input. This trades easier general prose input for stronger formal grounding. It is a viable different project if the team already knows Lean, but adopting it late would change the implementation and study substantially.

**Later: evolutionary search over explanation plans.** Explore trade-offs between brevity and explanatory coverage using validated source content and human preferences. Avoid unconstrained mutation of mathematical claims. Multiple agents or NSGA-II are unnecessary unless search itself becomes the research question.

**Later: authoring alternate proofs.** The user selects a strategy and the system proposes a different proof or repair. This goes beyond explanation into proving and requires separate correctness and statement-equivalence evaluation. Keep proposed repairs distinct from descriptions of the submitted proof.

**Longer term:** more mathematical domains, induction, full LaTeX and handwritten/PDF input. Each adds different ambiguity, data and verification costs. Do not bundle them into the first prototype.

## 7. Delivery plan and immediate decisions

- **25–26 October:** agree on the persona, pilot domain and claim boundaries; turn the outline into proposal slides and submit through the actual course channel. Ask teaching staff whether explanation authoring is a suitable creative activity.
- **Late October–early November:** annotate six representative proofs; prototype extraction and the raw-model comparison. If automatic structure mostly needs rewriting, narrow notation or test manually corrected structure explicitly.
- **November:** implement the correction/explanation interaction, freeze the rubric and held-out set, then run technical experiments and a small user pilot. Prioritise recording failures over adding features.
- **By 7 December:** prepare the demo/results deck with actual outputs and evidence, including limitations. Present on the assigned date.
- **8–23 December:** finish the report, reproducibility instructions, code/data permissions, AI-use reflection and task allocation. Preserve development history throughout.

Before implementation the team still needs to choose its members/responsibilities, model access and budget, exact input conventions, primary user group, and study recruitment. The proposed dates are planning milestones. No submission, teaching-staff approval, team invitations or experimental success is claimed.
