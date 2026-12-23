# Proof Explanation Studio

Group 41

Explore three Lean 4 proofs through AI-generated papers and interactive diagrams. The validator checks links to the source. Mathematical accuracy still needs human review.

## Run locally

Saved examples work offline with Python 3.10+ and a modern browser.

```sh
git clone https://github.com/jarod-2134/genai-proof-explainer-group-41.git
cd genai-proof-explainer-group-41
python -m backend.server --host 127.0.0.1 --port 8000
```

Open [the Studio](http://127.0.0.1:8000) to explore proofs or compare models. [Demo](demo/README.md)

For live generation, set `OPENAI_API_KEY` or `$env:STUDIO_USE_CODEX = '1'` (PowerShell, signed-in Codex CLI) before startup. Generate sends your Lean code and learner brief to the selected provider without compiling the code.

Get participant consent and keep `runs/study_responses/` private.

## Reproduce the results

PDF export requires Edge or Chrome.

```sh
python -m pip install -r requirements-dev.txt
python -m backend.analyze_runs
python -m backend.paper_builder
python -m unittest discover -s backend/tests -v
```

[Runs](runs/) compare Terra and Astra on [Mathlib4](https://github.com/leanprover-community/mathlib4/tree/c2eaf807294d861704d89fbb9b72dba704741f0a) proofs (Apache-2.0). T3 Code with Gemini Neon and GPT-6.3 Astra assisted with planning, code, slides, analysis and writing.

## Milestones

- Oct 25–29 — Proposal and prototype design
- Dec 5–7 — Studio, validator, PDFs and model comparison
- Dec 8–9 — Five-reader pilot, revised study and demo
- Dec 2026 — 46-reader study, analysis and report

## Task allocation

Everyone recruited readers and wrote the report. Jarod contributed to all research tasks.

| Member | Main tasks | Share |
|---|---|---:|
| Jarod de Graaf | Studio, integration and demo | 40% |
| Kevin Kruijthof | Proof selection, mathematical checks and model comparison | 20% |
| Ulas Ahmet Kirac | Pilot, study design and reader sessions | 20% |
| Can Nuri | Literature review, analysis and figures | 20% |
