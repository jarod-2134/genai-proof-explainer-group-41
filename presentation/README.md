# Research Presentations

## Demo & Results Presentation (December 7, 2026 — 30% of grade)

- [Demo & Results PowerPoint](proof-explanation-studio-demo-results.pptx): 11 minimalist visual-aid slides in a clean **Swiss Monochrome & Muted Slate** palette (alabaster `#FAFAF8`, architectural charcoal `#181C20`, single restrained slate accent `#344E68`, whisper-tinted surfaces, Office-safe `Arial` + `Consolas`, with full talking points in Speaker Notes). Includes native PowerPoint charts backed directly by `runs/summary.json`, 3-tier compact Mathlib4 ladder, `Qwen3.5-0.8B` disqualified baseline case, `GPT-6.1 Terra (medium)` vs. `GPT-6.2 Astra (xhigh)` real benchmark comparison, exact-A4 previews of the compiled monochrome ≤ 2-page formal PDFs, ready-to-run Human Study protocol, limitations/roadmap, and full AI disclosure.
- [Demo & Results PDF](proof-explanation-studio-demo-results.pdf): static export verified with zero text-box overflow and passing OOXML validation.
- Rebuild: `npm run build:demo` followed by `powershell -ExecutionPolicy Bypass -File .\export_demo_results.ps1`.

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
