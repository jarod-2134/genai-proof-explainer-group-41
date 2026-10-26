# Research proposal presentation

Latest deliverables:

- [PowerPoint](proof-explanation-studio-revised.pptx): 13 slides with an optimisation hypothesis, diverse proof cases, build plan, speaker notes, native editable figures and embedded Libron.
- [PDF](proof-explanation-studio-revised.pdf): static slide states.
- [Motion preview](proof-motion-preview-revised.mp4): the counter-and-box pigeonhole example.
- [Development guide](../docs/development-guide.md): proposed stack, contracts, practical build sequence, dated checkpoints, roles and fallbacks.

The deck uses an off-white paper background with pale blue and sage corners, dark slate text and Libron typography. Fine outlines, framed comparisons and simple decision shapes group the content throughout the presentation. The neural drawing is conceptual; it is not a literal transformer architecture or a proposal to add neurons. Examples remain candidate designs, not outputs from an implemented application.

## Playback

Use Slide Show mode in a recent desktop PowerPoint for the counter movement between slides 5 and 6. This is the only Morph transition. The other examples, conceptual network and schedule stay still. The PDF is static; the MP4 is a separate rendered preview, not an embedded video in the deck.

The examples show possible explanations, not compulsory proof-to-picture assignments: De Morgan through rings, pigeonhole through capacity, intermediate values through a park walk, and Euclid through a construction. The optimisation slide presents the team's hypothesis: AI can use feedback to search for representations humans understand. Gradient descent is a textual-feedback analogy, not a universal convergence guarantee.

## Rebuild

Install the bundled Libron regular/bold fonts, then run from this directory with Node.js and Microsoft PowerPoint on Windows:

```powershell
npm ci
npm run build
.\export_proposal.ps1
```

The generator writes the deck and `animation-plan.json`. The export script applies the animation plan, embeds fonts, exports PDF and slide PNGs, and checks text-box bounds. Temporary previews are in the ignored `.local/presentation-preview` folder. Existing user presentations remain open.

Libron's SIL Open Font License and copyright notice are retained in `assets/fonts`. Source references and the Codex assistance declaration are in the deck and notes. Review the proposal and add team names if the course requires them; no submission has been performed.
