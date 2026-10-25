# Proposal presentation

- `proof-explanation-proposal-clean.pptx`: latest six-slide presentation with speaker notes and staged animations.
- `proof-explanation-proposal-clean.pdf`: static export showing the complete diagrams.
- `build_proposal.cjs`: editable slide source. Diagrams use native PowerPoint shapes.

The revised deck centres on three examples: rearranging a conjunction, splitting a rectangle, and growing squares with odd numbers. Slides 2, 3 and 4 use five click-to-reveal stages in total. Play the PowerPoint in Slide Show mode to see them; the PDF is static. References, technical detail and the proposal's limitations are in the speaker notes. The earlier nine-slide files are retained because the original PowerPoint was locked during revision.

## Rebuild

Use Node.js and run these commands from this directory:

```powershell
npm ci
npm run build
.\export_proposal.ps1
```

The export script requires Microsoft PowerPoint on Windows. Install the bundled Libron regular and bold fonts before rebuilding so layout matches the checked version. It applies the click stages to named shapes, embeds fonts, exports PDF and slide PNGs, and checks text-box bounds. Temporary previews go in the ignored `.local/presentation-preview` folder. It closes only the presentation it opened and does not quit PowerPoint when other presentations were already open.

The Libron font files retain their SIL Open Font License and copyright notice in `assets/fonts`. The generated slide text and visuals were prepared with Codex assistance from the team's agreed research plan. Review and add the team's names before submission if required by the course.
