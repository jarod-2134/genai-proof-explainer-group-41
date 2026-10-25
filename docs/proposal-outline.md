# Proposal presentation outline

Updated to the chosen Lean-proof direction. The [PowerPoint](../presentation/proof-explanation-proposal.pptx) and [PDF](../presentation/proof-explanation-proposal.pdf) now follow this outline, with eight main slides and a references slide. The supplied schedule lists submission on **26 October 2026**, with presentations on **28 and 30 October**. Eight main slides is a design choice, not a course requirement.

## Slide 1: From a checked proof to a human explanation

**Main point:** Existing Lean proofs provide formal reasoning that GenAI can help humans understand and explore.

- Working title: **Proof Explanation Studio**.
- Input: an existing human-written or AI-produced Lean proof.
- Output: an explanation the user can inspect, manipulate and refine.

**Visual:** a proof beside a proposed interactive explanation. Label it as a concept, not an implemented system. Add actual team names when known.

## Slide 2: Formal correctness leaves an explanation problem

**Main point:** We want people to understand assumptions, strategy and reusable ideas.

- OpenAI's recent release includes Lean formalizations and discusses human understanding.
- A checked source does not certify every generated explanation.
- Mathematical discovery is the long-term ambition; the first study tests understanding and authoring.

**Visual:** a source-proof region linked to “Why is this step allowed?”

**Source:** [OpenAI's 6 October release](https://openai.com/index/sharing-ai-progress-in-mathematics/). Its [repository](https://github.com/openai/math) contains results at different verification stages; not all manuscripts have formalizations.

## Slide 3: Lean supplies structure; regex recognises patterns

**Main point:** Mathematical interpretation comes from Lean's elaborated information.

- Export goals, hypotheses, types, source locations and supported proof events.
- Regex helps suggest candidate explanatory blocks.
- Semantic checks enforce references, scope and permitted block operations.

**Visual:** an event linked to its before/after states and a candidate block. Do not imply regex alone verifies mathematics.

## Slide 4: Building blocks give GenAI room to compose

**Main point:** Fix the meaning of the pieces while letting the model choose how to use them.

- Candidate pieces: typed objects, assumptions, transformations, branches and constructions.
- Model choices: grouping, emphasis, representation, examples and pacing.
- Human choices: ask, manipulate, compare, edit and retain.

**Visual:** one source step arranged into two explanations. Start with screen objects; tangible pieces later use the same representation.

## Slide 5: A small example makes the idea concrete

**Main point:** Visual intuition and the source derivation need explicit connections.

- Candidate theorem: `a * (b + c) = a*b + a*c` over natural numbers.
- A split rectangle provides an intuition.
- If the source uses induction, explain its base and successor steps separately.
- Numeric tiles illustrate instances, not the universal theorem.

**Visual:** a rectangle beside an induction branch view. Label this as a candidate design, not a selected or locally checked Lean proof.

## Slide 6: Existing systems provide strong comparisons

**Main point:** Test whether generative composition adds value beyond existing structured views.

- Paperproof visualises goals, hypotheses and scopes.
- LeanTutor combines formalisation/checking and natural-language feedback.
- ProofWidgets4 is a possible integration route.
- Our focus is source-linked, human-directed explanation through reusable pieces.

**Visual:** fixed proof view beside a composed explanation. Do not claim historical novelty.

**Sources:** [Paperproof](https://github.com/Paper-Proof/paperproof), [LeanTutor](https://arxiv.org/abs/2506.08321), [ProofWidgets4](https://github.com/leanprover-community/ProofWidgets4).

## Slide 7: The test is whether people can use the reasoning

**Main point:** Measure faithfulness and demonstrated understanding alongside user control.

- Stage comparisons of text, fixed structure, structured generative text and block composition.
- Ask users to explain a step, identify its assumption or solve a related task.
- Experts assess unsupported claims and misleading visual operations.
- User edits and selected alternatives reveal how explanation authoring works.

**Visual:** a study design with a comprehension question. Outcomes remain proposed. A small user pilot can compare two main conditions after technical ablations.

## Slide 8: The first milestone is two inspectable Lean proofs

**Main point:** Demonstrate a complete small workflow before advanced research proofs.

- First: pin/build two sources, export their structure and implement the required blocks.
- November: generative interaction, comparison conditions and evaluation.
- December: demo/results and reproducible report.
- Later: tangible pieces, larger proofs and checked exploration of new lemmas.

**Visual:** a short timeline ending on 23 December. Roles, corpus, model budget and recruitment still need decisions.

## Production notes

Use Libron for new visual work, a mathematical glyph fallback and monospace for code. Preserve references in notes or a compact references slide. Use the local `pptx` skill when creating the deck. Declare AI assistance and label unbuilt interactions as proposed.
