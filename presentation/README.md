# Research Presentations

## Demo & Results Presentation (December 7, 2026 — 30% of grade)

- [Demo & Results PowerPoint](proof-explanation-studio-demo-results.pptx): 9 non-redundant visual-aid slides in an **Alabaster, Obsidian & Deep Lacquer Crimson** architectural exhibition style (cool alabaster `#EFEFED`, matte obsidian `#0E0D0F`, lacquer crimson `#8C161B` / `#5B0D11`, chamfered cut-corner geometry, `Bahnschrift` + `Segoe UI` + `Consolas`, zero placeholders and zero live-demo references, with full talking points in Speaker Notes). Combines 8 bespoke **Three.js WebGL + custom GLSL volumetric smoke + UnrealBloomPass** 3D mathematical sculptures and scenes (`three_studio.html` / `render_3d_scenes.mjs`), 4× supersampled **Python radial telemetry gauges** (`render_telemetry.py`), authentic captured screenshots of the built Studio UI and Terra vs. Astra SVG outputs (`capture_studio_artifacts.mjs`), live native PowerPoint charts from `runs/summary.json`, gallery-framed previews of the compiled monochrome ≤ 2-page formal PDFs, measured Tier-1 validator fault recovery, and transparent AI disclosure.
- [Demo & Results PDF](proof-explanation-studio-demo-results.pdf): static export (`2.74 MB`) verified with zero text-box overflow and passing OOXML validation.
- Rebuild: `npm run render:3d`, `npm run render:telemetry`, `npm run capture:studio`, `npm run build:demo`, then `powershell -ExecutionPolicy Bypass -File .\export_demo_results.ps1`.

## Earlier Proposal Presentation (October 26, 2026)

- [PowerPoint](proof-explanation-studio-revised.pptx): three visual main slides plus one sources slide, for a three-minute proposal; speaker cues, native editable figures and embedded Libron.
- [PDF](proof-explanation-studio-revised.pdf): static slide states.
- [Supplementary counting demo](proof-motion-preview-revised.mp4): the earlier counter-and-box illustration, separate from the three-slide talk.
- [Development guide](../docs/development-guide.md): proposed stack, contracts, practical build sequence, dated checkpoints, roles and fallbacks.

The deck uses an off-white paper background with pale blue and sage corners, dark slate text and Libron typography. Fine outlines, framed comparisons and simple decision shapes group the content throughout the presentation. The neural drawing is conceptual; it is not a literal transformer architecture or a proposal to add neurons. Examples remain candidate designs, not outputs from an implemented application.

## Playback

The current four-page deck is static. Slides01–03 are the counted presentation; the extra sources page is labelledS. Speaking cues allocate about50seconds,60seconds and60seconds, leaving10seconds for transitions. Questions are outside the three-minute slot. Detailed Q&A/method notes follow the short cues.

The AI chooses representations for the proof and reader; the regions, objects and park walk are illustrations, not fixed templates. The research question asks whether an LLM can find an optimal explanation for a proof and reader. Feedback guides the search; a finite experiment can identify the best tested candidate, not certify a global optimum. The roadmap uses Ground → Build → Test steps rather than dates. No application or learner results are claimed. The supplementary MP4 is retained as a separate illustration and is not the current deck's playback or part of the talk.

## Rebuild

Install the bundled Libron regular/bold fonts, then run from this directory with Node.js and Microsoft PowerPoint on Windows:

```powershell
npm ci
npm run build
.\export_proposal.ps1
```

The generator writes the deck and `animation-plan.json`. The export script applies the animation plan, embeds fonts, exports PDF and slide PNGs, and checks text-box bounds. Temporary previews are in the ignored `.local/presentation-preview` folder. Existing user presentations remain open.

Libron's SIL Open Font License and copyright notice are retained in `assets/fonts`. Source references and the Codex assistance declaration are in the deck and notes. Review the proposal and add team names if the course requires them; no submission has been performed.
