# Proposal presentation outline

Draft content only, as requested. No slide deck has been created. The supplied course schedule lists slide submission on **26 October 2026**, with presentations on **28 and 30 October**. Confirm the live course instructions and assigned slot. The following eight-slide structure is a suggestion; no required duration or slide count was found in the supplied briefs.

## Slide 1: Helping people explain mathematical proofs

**Main point:** We propose a creative support tool for authoring explanations of existing mathematical proofs.

- Working title: **Proof Explanation Studio**.
- A user brings a proof, corrects its extracted steps and compares explanations.
- Target audience: students explaining an argument to a peer. Team names to be supplied by the team.

**Visual:** one short proof beside an explanation of its difficult step. Label both as a proposed interaction, not a working prototype.

## Slide 2: Correct steps can still be difficult to explain

**Main point:** Explanations require choices about omitted reasoning, examples and audience knowledge.

- Example: from n = 2k to n² = 2(2k²), then conclude evenness.
- The author chooses whether to expand the algebra or explain the definition.
- The system should support the author's choices and preserve the original assumptions.

**Visual:** highlight the same step with two different explanation requests. Note that a numeric example illustrates a claim but does not prove it.

## Slide 3: Regex recognises pieces of a proof

**Main point:** Extraction, mathematical interpretation and validity are separate problems.

- Regex recognises headings, step markers, formula tokens and explicit references.
- A grammar handles supported expression structure. The user corrects ambiguous prose and assumptions.
- General mathematical correctness needs human review or a suitable formal checker.

**Visual:** a proof with source spans marked and one unresolved dependency. Avoid labelling a parsed proof “verified.”

## Slide 4: The user creates and refines the explanation

**Main point:** The proposed interaction combines deterministic extraction, editable structure and a generative model.

1. Paste a short typed proof.
2. Inspect and correct the proposed step structure.
3. Generate explanations at a chosen detail level.
4. Compare, edit and retain an explanation with source links.

**Visual:** a simple interaction flow. Clearly mark any drawn interface as a mockup.

## Slide 5: The research question is whether structure helps

**Main point:** Does user-correctable structure improve explanation authoring compared with the same LLM seeing raw text?

- LeanTutor combines formalisation, proof checking and natural-language feedback.
- Paperproof visualises formal proof states; NaturalProver grounds proof generation in references.
- Our focus is faithful explanation of a supplied proof and human control over its presentation.

**Visual:** source proof plus raw-text and structured conditions. Do not claim this combination is historically novel.

**Sources for notes:** [LeanTutor](https://leantutor.org/), [Paperproof](https://github.com/Paper-Proof/paperproof), [NaturalProver](https://arxiv.org/abs/2205.12910), [creativity support](https://doi.org/10.1145/1323688.1323689).

## Slide 6: A small experiment can expose the trade-offs

**Main point:** Compare explanation quality with correction effort and human control.

- Fixed template, raw-proof LLM, extraction-assisted LLM and user-corrected structure.
- Expert review of faithfulness, mathematical correctness and missing assumptions.
- Small counterbalanced authoring study with matched proofs, user edits and interviews.
- Proposed scale: six development proofs, then roughly 24–40 reviewed proofs and 6–10 users if feasible.

**Visual:** a study design diagram, with all counts labelled “proposed.” No outcome charts before data exists.

## Slide 7: Preserving a flawed proof is part of the test

**Main point:** A fluent explanation can hide an altered assumption.

- Input flaw: “any integer n” is written as 2k without establishing integer k.
- Desired behaviour: expose the gap and preserve the submitted text.
- Failure: silently change the premise to “even integer n.”

**Visual:** the changed assumption and its consequence. Label the example as hand-written.

**Sources for notes:** [robustness of proof autoformalisation, 2026 preprint](https://arxiv.org/abs/2606.14867), [statement evaluation](https://aclanthology.org/2025.emnlp-main.907/).

## Slide 8: The first version stays focused

**Main point:** Start with typed elementary number-theory proofs and one pretrained model.

- November: extraction prototype, correction workflow and evaluation.
- December: demo/results, then reproducible implementation and final report.
- Extensions: assumption/scope views, trusted-definition retrieval, or an adapter for existing Lean proofs.
- Open decisions: team roles, model budget, exact input conventions and study participants.

**Visual:** a short dated timeline ending on 23 December. Use the team's actual names and assignments when known.

## Notes for turning this into slides

Use Libron for new visual work, with a suitable mathematical glyph fallback and monospace for regex/code. Keep source URLs in speaker notes or a compact references slide. The local `pptx` skill covers generation, rendering and visual verification when the team asks for the actual deck.

The presentation must describe a proposal. Do not imply that the parser, UI, checker or study already exists. Explain the creative activity as human authoring and exploration of explanations, and ask for feedback on that fit. Declare AI assistance according to the course requirements.
