# Proposal presentation

- `proof-explanation-proposal.pptx`: editable presentation with speaker notes and clickable references.
- `proof-explanation-proposal.pdf`: fixed-layout export for sharing and presenting.
- `build_proposal.cjs`: editable slide source. Diagrams use native PowerPoint shapes.

The deck has eight main slides plus a references/status slide. Speaker notes suggest approximately 6–7 minutes for the main presentation; the course briefs did not specify a duration. The deck describes a proposal, with a screen-based first version and tangible pieces as future work. No prototype or experimental results are claimed.

## Rebuild

Use Node.js and run these commands from this directory:

```powershell
npm ci
npm run build
.\export_proposal.ps1
```

The export script requires Microsoft PowerPoint on Windows. Install the bundled Libron regular and bold fonts before rebuilding so layout matches the checked version. It embeds fonts through PowerPoint's save operation, exports PDF and slide PNGs, and checks text-box bounds. Temporary previews go in the ignored `.local/presentation-preview` folder. It closes only the presentation it opened and does not quit PowerPoint when other presentations were already open.

The Libron font files retain their SIL Open Font License and copyright notice in `assets/fonts`. The generated slide text and visuals were prepared with Codex assistance from the team's agreed research plan. Review and add the team's names before submission if required by the course.
