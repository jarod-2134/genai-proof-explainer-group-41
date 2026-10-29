# Proof Explanation Studio

Generative AI research project exploring how existing Lean proofs can become explanations and manipulable visualisations that help humans understand the mathematics.

The chosen input is **existing Lean 4 proofs**, whether written by humans or AI. GenAI chooses an explanation suited to the proof and reader: a diagram, story, physical analogy, dialogue, symbolic argument or another representation. Lean supplies mathematical context; regex can label patterns without prescribing the explanatory world.

**Status:** research planning. No Lean extractor, model integration, visual interface or experiments have been implemented.

- [Research analysis and proposed implementation](docs/research-plan.md)
- [Proposal presentation outline](docs/proposal-outline.md)
- [Proposal PowerPoint](presentation/proof-explanation-studio-revised.pptx), [PDF](presentation/proof-explanation-studio-revised.pdf) and [supplementary counting demo](presentation/proof-motion-preview-revised.mp4)
- [Development roadmap and build guide](docs/development-guide.md)
- [Local skills and sources](docs/skills.md)

## Proposed first version

A user selects a Lean proof and states what they need to understand. The model proposes a representation, describes its correspondence to the mathematics, composes available tools and offers alternatives. Tools are extensible; an unsupported proposal can request a new capability. Source-derived explanations, alternative checked arguments and intuition-only analogies have distinct provenance.

Start on screen with set reasoning and finite counting, then add analysis and number-theory cases. The three-minute presentation illustrates rings, objects and a park walk; these are possible choices, not fixed assignments. Tangible representations and advanced AI-produced research proofs are later work after the first choices have been evaluated.

## Working together

Clone this private repository after the owner grants access:

```powershell
git clone https://github.com/jarod-2134/genai-proof-explainer.git
cd genai-proof-explainer
```

There is no application to run yet. Runtime requirements and run instructions will be added with the prototype. The proposed components are a version-pinned Lean exporter, proof context, one pretrained model, an open representation proposal and an extensible renderer. The proposed stack uses Python/FastAPI/Pydantic for orchestration and shared formats, and React/TypeScript/SVG for the interface; these selections still need a feasibility check.

Use small commits throughout development. Keep human-study data, credentials, model weights, and raw private logs out of Git. The original course PDFs stay local; obtain them from the course materials. Skills also stay local; see the skills guide for team setup.

## AI use

On 25 October 2026, Codex assisted with reviewing the supplied course materials, finding relevant literature, drafting the research plan and presentation outline, installing local skills, and preparing this repository. The team must review these drafts and declare subsequent AI use in the final report. Proposed experiments and examples are not results.

## Development milestones and task allocation

- **25 October 2026:** initial research analysis, proposal outline, local skills, and private repository setup, assisted by Codex. No implementation completed.
- **25 October 2026:** direction refined to existing Lean proofs, generative explanations and visual building blocks; screen-based interaction first and tangible pieces eventually.
- **25 October 2026:** proposal presentation created with eight main slides, a references slide, speaker notes and a PDF export, assisted by Codex. Rebuild instructions are in [presentation/README.md](presentation/README.md).
- **25 October 2026:** presentation simplified to six slides with three visual examples and click-to-reveal animations. Technical detail and references moved to speaker notes.
- **25 October 2026:** expanded presentation rebuilt with a circuit theme, moving proof pieces, a neural-model architecture view, implementation contracts, a six-week roadmap and workstreams. Added a practical development guide and rendered motion preview.
- **Proposed responsibilities, not assigned:** Lean extraction and proof selection; generative explanation and visual interaction; evaluation/data; report and presentation. Combine responsibilities for a two-person team. Record actual names and contributions here when the team allocates work.
