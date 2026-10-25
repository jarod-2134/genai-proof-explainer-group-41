# Proof Explanation Studio

Generative AI research project exploring how structured representations of mathematical proofs can help people create faithful, useful explanations.

The intended input is **general mathematical proofs**, rather than proofs about regular expressions. Regex will help recognise proof markers and tokens; mathematical structure, interpretation, and correctness require separate treatment.

**Status:** research planning. No parser, model integration, or proof checker has been implemented, and no experiments have been run.

- [Research analysis and proposed implementation](docs/research-plan.md)
- [Proposal presentation outline](docs/proposal-outline.md)
- [Local skills and sources](docs/skills.md)

## Proposed first version

A user supplies a short, typed proof, reviews the extracted steps and assumptions, then creates and edits alternative explanations. Each explanation points back to source steps. Extraction confidence and mathematical checking have separate status labels.

Start with a small collection of elementary number-theory proofs. Support plain text and a documented subset of inline mathematical notation. Broader mathematics is the research direction; arbitrary mathematical understanding and verification are outside the first version.

## Working together

Clone this private repository after the owner grants access:

```powershell
git clone https://github.com/jarod-2134/genai-proof-explainer.git
cd genai-proof-explainer
```

There is no application to run yet. Runtime requirements and run instructions will be added when the team chooses and implements the first prototype. The proposed stack is Python, standard-library regex, a small grammar parser if needed, one pretrained language model, and a lightweight interface.

Use small commits throughout development. Keep human-study data, credentials, model weights, and raw private logs out of Git. The original course PDFs stay local; obtain them from the course materials. Skills also stay local; see the skills guide for team setup.

## AI use

On 25 October 2026, Codex assisted with reviewing the supplied course materials, finding relevant literature, drafting the research plan and presentation outline, installing local skills, and preparing this repository. The team must review these drafts and declare subsequent AI use in the final report. Proposed experiments and examples are not results.

## Development milestones and task allocation

- **25 October 2026:** initial research analysis, proposal outline, local skills, and private repository setup, assisted by Codex. No implementation completed.
- **Proposed responsibilities, not assigned:** proof representation/extraction; model prompts and explanation interface; evaluation/data; report and presentation. Combine responsibilities for a two-person team. Record actual names and contributions here when the team allocates work.
