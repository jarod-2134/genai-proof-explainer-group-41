# Proof Explanation Studio presentation

Latest deliverables:

- [PowerPoint](proof-explanation-studio-revised.pptx): 17 slides with speaker notes, native editable diagrams and embedded Libron.
- [PDF](proof-explanation-studio-revised.pdf): static slide states.
- [Motion preview](proof-motion-preview-revised.mp4): a short rendered excerpt showing moving proof pieces and rectangle partitioning.
- [Development guide](../docs/development-guide.md): proposed stack, contracts, practical build sequence, dated checkpoints, roles and fallbacks.

The deck uses a charcoal-to-petrol gradient, a faint mathematical grid and Libron typography. Muted sage, steel and bronze distinguish proof objects and diagram roles. The neural drawing is conceptual; it is not a literal transformer architecture or a proposal to add neurons. Examples remain candidate designs, not outputs from an implemented application.

## Playback

Use Slide Show mode in a recent desktop PowerPoint for the object movements. Slides 4–5 move the same proof pieces; slides 6–7 partition the same tiles. These are the only Morph transitions. Network diagrams and the development schedule stay still, with no entrance effects or animated transitions. The PDF is static; the MP4 is a separate rendered preview, not an embedded video in the deck.

Earlier versions are retained under their previous filenames. The revised files above supersede them.

## Rebuild

Install the bundled Libron regular/bold fonts, then run from this directory with Node.js and Microsoft PowerPoint on Windows:

```powershell
npm ci
npm run build
.\export_proposal.ps1
```

The generator writes the deck and `animation-plan.json`. The export script applies the animation plan, embeds fonts, exports PDF and slide PNGs, and checks text-box bounds. Temporary previews are in the ignored `.local/presentation-preview` folder. Existing user presentations remain open.

Libron's SIL Open Font License and copyright notice are retained in `assets/fonts`. Source references and the Codex assistance declaration are in the deck and notes. Review the proposal and add team names if the course requires them; no submission has been performed.
