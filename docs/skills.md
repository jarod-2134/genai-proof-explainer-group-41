# Local skills

Skills live in this project's `.agents/skills`; global configuration was not changed. The folder is ignored by Git because it contains personal workflow copies and machine-specific guidance. The repository shares this setup guide rather than those personal copies.

## Added for this project

**pptx — Anthropic.** For creating, editing, rendering and inspecting PowerPoint files when the team is ready to make the presentation. Installed as a complete skill folder, including its helpers and licence. [Source](https://github.com/anthropics/skills/tree/dbd4588f9e1033efb41dad4bef2f7947c8993d44/skills/pptx). Pinned source commit: `dbd4588f9e1033efb41dad4bef2f7947c8993d44`.

**jupyter-notebook — OpenAI.** For reproducible prompt/parser experiments, organised notebooks and validation. No notebook or Python environment was created merely by installing the skill. [Source](https://github.com/openai/skills/tree/49f948faa9258a0c61caceaf225e179651397431/skills/.curated/jupyter-notebook). Pinned source commit: `49f948faa9258a0c61caceaf225e179651397431`.

Both are from the publishers' own repositories. At discovery, the skills.sh listings reported approximately 241,400 installs for pptx and 5,600 for jupyter-notebook; these counts change and are popularity signals, not correctness guarantees. [pptx listing](https://www.skills.sh/anthropics/skills/pptx), [notebook listing](https://www.skills.sh/openai/skills/jupyter-notebook).

## Personal skills made available locally

The requested project-sync policy copied 18 missing personal skill folders and preserved the shared originals. Relevant ones include:

- `focused-execution`: keep implementation and verification within the requested scope.
- `pdf`: read course PDFs and inspect future PDF exports.
- `frontend-design`: guide the explanation interface when UI implementation starts.
- `find-skills` and `project-skill-sync`: discover and maintain local capabilities.

The other copied personal skills need not be loaded for this task. There is no benefit to loading the entire library into every prompt.

## Team setup

From the cloned project root, teammates can install the two public skills locally:

```powershell
npx skills add anthropics/skills --skill pptx --agent codex --copy -y
npx skills add openai/skills --skill jupyter-notebook --agent codex --copy -y
```

These commands follow the upstream default branch and may fetch a newer revision. For exact reproduction, install the paths at the pinned commits above using a skill installer that accepts an explicit revision and `.agents/skills` destination. Review source changes before updating. Keep bundled licence files intact.

New skills become discoverable on the next turn or after refreshing/restarting the agent session, depending on the host. Instructions and helper files can be read directly in the meantime. Installing a skill does not install its optional runtime dependencies: check Python/Node packages and rendering tools when an actual notebook or deck is requested.

## Deliberately deferred

No generic “regex proof” skill can supply mathematical soundness. Domain rules, annotated examples and meaningful evaluation belong in the project. The chosen direction now requires Lean tooling and a proof-information exporter; the exact tools and versions need a feasibility check before installation. A paper-writing skill may help with the final report, but is not required to begin the prototype. No additional web framework, theorem prover, model weights or paid service was installed.
