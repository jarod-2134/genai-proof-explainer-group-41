# Proof Explanation Studio

**Group 41 · 4036GENAIY Generative AI · Leiden University**

Proof Explanation Studio helps students explore how a checked Lean 4 proof works. It pairs the original source with model-generated mathematical papers and interactive diagrams. The validator checks references, scopes, coverage, and rendering rules. Mathematical faithfulness and teaching value require human review.

## Run locally

Requires Python 3.10+ and a modern browser. Replay uses bundled runs, papers, fonts, and KaTeX. It needs no package install, API key, or internet connection after cloning.

```sh
git clone https://github.com/jarod-2134/genai-proof-explainer-group-41.git
cd genai-proof-explainer-group-41
python -m backend.server --host 127.0.0.1 --port 8000
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000).

- **Explorer** — Pick a theorem and model. Read the paper or switch to **Interactive SVG** to step through the proof and highlight corresponding Lean references. **Deterministic Gate & Fault Test** demonstrates rejection of invalid references.
- **Compare** — Inspect both models on the same theorem. **0.8B Baseline** shows the qualitative Qwen case.
- **Human Study** — With consent, assign a student to one blinded paper per theorem or a teacher to both. Select the proof order and use a participant code. Responses stay in local `runs/study_responses/`.
- **Demo** — [Slides, walkthrough, and handouts](demo/README.md).

## Reproduce

Install [the development requirements](requirements-dev.txt) with `python -m pip install -r requirements-dev.txt`. PDF generation also requires Edge or Chrome. Slide export requires Node.js and PowerPoint on Windows.

```sh
python -m backend.analyze_runs
python -m backend.paper_builder
python -m unittest discover -s backend/tests -v
```

The [corpus](corpus/) contains three short verbatim [Mathlib4 proofs](https://github.com/leanprover-community/mathlib4/tree/c2eaf807294d861704d89fbb9b72dba704741f0a) (Apache-2.0). [Runs](runs/) contains the six benchmark runs and six separate manuscripts. This project uses pretrained models and performs no training. Codex and Gemini assisted with planning, implementation, and slides. GPT-6.1 Terra (medium) and GPT-6.2 Astra (xhigh) generated the experimental outputs. Qwen3.5-0.8B was evaluated qualitatively. The [automated results](runs/summary.json) describe these two configurations. The five-reader pilot assessed feasibility, and comprehension results are pending.

## Development milestones

- **October 25–29** — Defined the research question, designed the prototype, and prepared the proposal.
- **December 5–7** — Built the Lean corpus, validator, interactive Studio, and PDF pipeline. Ran the six model comparisons and prepared the demo.
- **December 8–9** — Recorded the five-reader feasibility pilot, prepared the revised evaluation materials, and packaged the offline demo.

## Task allocation

Group 41 members are Jarod de Graaf, Ulaş Kiraç, Kevin Kruijthof, and Can Nuri. The team will confirm individual contributions before submission.
