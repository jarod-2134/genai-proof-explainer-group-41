# Proof Explanation Studio presentation

Latest deliverables:

- [PowerPoint](proof-explanation-studio.pptx): 17 slides with speaker notes, native editable diagrams and embedded Libron.
- [PDF](proof-explanation-studio.pdf): static slide states.
- [Motion preview](proof-motion-preview.mp4): a short rendered excerpt showing moving proof pieces, rectangle partitioning and the model making room for our components.
- [Development guide](../docs/development-guide.md): proposed stack, contracts, practical build sequence, dated checkpoints, roles and fallbacks.

The circuit theme uses teal for formal context, violet for the existing pretrained model and amber for the parts we propose to build. The neural drawing is conceptual; it is not a literal transformer architecture or a proposal to add neurons. Examples remain candidate designs, not outputs from an implemented application.

## Playback

Use Slide Show mode in a recent desktop PowerPoint for the full animations. Slides 4–5 move the same proof pieces; slides 6–7 partition the same tiles; slides 8–9 resize the model and introduce our surrounding modules. These use Morph. Wipe sequences show network flow and roadmap progression. The PDF is static; the MP4 is a separate rendered preview, not an embedded video in the deck.

The previous nine-slide and six-slide versions are retained under their earlier filenames. The latest files above supersede them.

## Rebuild

Install the bundled Libron regular/bold fonts, then run from this directory with Node.js and Microsoft PowerPoint on Windows:

```powershell
npm ci
npm run build
.\export_proposal.ps1
```

The generator writes the deck and `animation-plan.json`. The export script applies the animation plan, embeds fonts, exports PDF and slide PNGs, and checks text-box bounds. Temporary previews are in the ignored `.local/presentation-preview` folder. Existing user presentations remain open.

Libron's SIL Open Font License and copyright notice are retained in `assets/fonts`. Source references and the Codex assistance declaration are in the deck and notes. Review the proposal and add team names if the course requires them; no submission has been performed.
