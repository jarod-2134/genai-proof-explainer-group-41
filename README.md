# Proof Explanation Studio

Generative AI research project exploring how existing, formally verified Lean 4 proofs can become adaptive, grounded visual explanations that help humans understand the underlying mathematics.

The input is **existing Lean 4 proofs** (human- or AI-written). Formal declarations, types, scopes, and proof events stay fixed (`ProofRecord`), while a pretrained LLM chooses an open explanatory world (`RepresentationProposal`), maps visual elements back to Lean references with explicit provenance, and plans deterministic rendering via general v1 SVG tools (`RenderPlan`) or logs unsupported capabilities (`ToolRequest`).

**Status:** working local prototype, 6 validated controlled benchmark runs (`GPT-6.1 Terra [medium]` vs. `GPT-6.2 Astra [xhigh]`), blinded human-study interface, and Demo & Results presentation ready for December 7, 2026. Human pilot recruitment is pending (no learner comprehension scores are claimed yet).

## Key Deliverables & Documentation

- **Demo & Results Presentation (Dec 7):** [PowerPoint](presentation/proof-explanation-studio-demo-results.pptx) (9 slides) · [PDF](presentation/proof-explanation-studio-demo-results.pdf) · Generator [build_demo_results.cjs](presentation/build_demo_results.cjs) · 3D Studio [three_studio.html](presentation/three_studio.html)
- **Formal Academic Mathematical Papers (≤ 2 Pages PDF Each):** Pure black-and-white Computer Modern / KaTeX LaTeX-style expositions written by both models (`runs/<proofId>/<model>.paper.json`) and compiled into `papers/` ([manifest.json](papers/manifest.json)) — [Tier 3 Tychonoff (Astra xhigh)](papers/tier3_tychonoff_ultrafilter/gpt-6.2-astra-xhigh.pdf), [Tier 2 Preconnected IVT (Astra xhigh)](papers/tier2_ivt_preconnected/gpt-6.2-astra-xhigh.pdf), [Tier 1 De Morgan (Astra xhigh)](papers/tier1_compl_union/gpt-6.2-astra-xhigh.pdf), and matching `GPT-6.1 Terra (medium)` PDFs.
- **Earlier Proposal Presentation (Oct 26):** [PowerPoint](presentation/proof-explanation-studio-revised.pptx) · [PDF](presentation/proof-explanation-studio-revised.pdf) · [Outline](docs/proposal-outline.md)
- **Continuation Handoff & Agent Rules:** [HANDOFF.md](HANDOFF.md) · [AGENTS.md](AGENTS.md)
- **Research Plan & Roadmap:** [research-plan.md](docs/research-plan.md) · [development-guide.md](docs/development-guide.md)
- **Benchmark Results:** [runs/summary.json](runs/summary.json) (computed deterministically from the 6 isolated runs in `runs/`)
- **Disqualified Baseline Record:** [corpus/qwen_failed_baseline.json](corpus/qwen_failed_baseline.json) (`Qwen3.5-0.8B`)

## Three-Tier Compact Lean 4 Corpus

All three proofs are verbatim Mathlib4 declarations pinned to commit `c2eaf807294d861704d89fbb9b72dba704741f0a` (Apache-2.0) and strictly ≤ 9 lines long to prevent cognitive fatigue during human examination:

1. **Tier 1 · Trivial (2 lines):** `Set.compl_union` (`Mathlib/Order/BooleanAlgebra/Set.lean`) — De Morgan's law for sets via opaque `compl_sup` delegation.
2. **Tier 2 · College-Hard (8 lines):** `intermediate_value_univ₂` (`Mathlib/Topology/Order/IntermediateValue.lean`) — Intermediate Value Theorem via `PreconnectedSpace` closed-set covering (`isClosed_le`, `le_total`, `le_antisymm`) without bisection or suprema.
3. **Tier 3 · Professor-Hard (9 lines):** `isCompact_pi_infinite` (`Mathlib/Topology/Compactness/Compact.lean`) — Tychonoff's theorem via ultrafilter pushforward (`Ultrafilter.map`), `nhds_pi`/`le_pi`, and the Axiom of Choice (`choose`).

## Running the Prototype Locally

### Runtime Requirements
- **Python 3.10+** (standard library only — zero external `pip` dependencies required to run the server, validator, analyzer, or tests).
- **Optional (for rebuilding slides):** Node.js 18+ (`presentation/package.json` uses `pptxgenjs`) and Microsoft PowerPoint on Windows (`presentation/export_demo_results.ps1`).
- **Optional (for live API generation):** Set `OPENAI_API_KEY` (and optionally `OPENAI_API_BASE`) in your environment. Without an API key, the Live / Replay Planner serves exact pre-recorded runs with explicit provenance disclosure.

### Quick Start (Cloning on Another Machine)

```powershell
git clone https://github.com/jarod-2134/genai-proof-explainer.git
cd genai-proof-explainer

# Optional dev dependencies for PDF compilation / telemetry gauges:
pip install -r requirements-dev.txt

# Start Proof Explanation Studio (serves frontend + JSON APIs)
python -m backend.server --host 127.0.0.1 --port 8000
```

Then open **http://127.0.0.1:8000** in your browser.

### User Guide (4 Studio Modes)
1. **Studio Explorer:** Select any of the 3 proof tiers, switch between `GPT-6.1 Terra (medium)` and `GPT-6.2 Astra (xhigh)`, toggle `Initial (v1)`, `Revised (v2)`, or `1-Step Repaired`, hover SVG elements to cross-highlight matching Lean 4 lines and scopes, step through proof events, toggle interactive assumption probes, switch inline to **Readable Paper (2 pp)** or **Download PDF**, or click **"Test live validator rejection"** to verify that invalid IDs, scope leaks, and unsupported tools are blocked.
2. **Astra vs. Terra:** Compare both models side-by-side on the same proof, open each model's compiled ≤ 2-page PDF paper directly, and inspect the live deterministic cross-tier metrics matrix.
3. **Qwen3.5-0.8B Case:** Inspect why the course brief's suggested 0.8B local baseline was qualitatively disqualified on higher-tier Lean proofs as unfair to the primary research question.
4. **Human Study:** Run a blinded, counterbalanced participant session (consent-gated, pseudonymous IDs, Arms A/B/C across Reviewed Text / Terra / Astra, timed trials, 0–6 rubric questions separated from 1–5 confidence/clarity ratings, anonymized JSON export to `runs/study_responses/`).

### Verification & Re-Analysis Commands

```powershell
# Re-validate all 6 model runs and regenerate runs/summary.json
python -m backend.analyze_runs

# Compile all 6 runs into <= 2-page readable A4 mathematical papers (PDF + HTML)
python -m backend.paper_builder

# Run all unit, validator, HTTP API, SVG layout, and PDF paper tests
python -m unittest discover -s backend/tests -v

# Rebuild Demo & Results slides (PowerPoint + PDF + overflow verification)
cd presentation
npm run build:demo
powershell -ExecutionPolicy Bypass -File .\export_demo_results.ps1
```

## Summary of Benchmark Findings (`runs/summary.json`)

- **Qwen3.5-0.8B (Exploratory Disqualified Baseline):** Failed to preserve formal Lean bindings on Tier 2–3 proofs (hallucinated calculus bisection on Preconnected IVT; collapsed on Tychonoff ultrafilters). Excluded qualitatively without fabricated scores.
- **GPT-6.1 Terra (medium) vs. GPT-6.2 Astra (xhigh) across 6 isolated runs:**
  - **First-pass deterministic gate:** Astra **3/3** (0 errors, 0 warnings); Terra **2/3** (Tier 1 failed with 6 missing singular `proofRef` fields on probe options → rescued to **3/3** by bounded 1-step schema repair).
  - **Formal expression coverage:** Astra **100%** across all 3 tiers; Terra **95.8%** avg (missed `expr_product_set` on Tier 3 Tychonoff: 87.5%).
  - **Propose → Assess → Revise expansion:** Astra expanded visual operations by **+92%** (`13.0 → 25.0` avg ops) to fix specific misconceptions; Terra expanded by **+10%** (`13.3 → 14.7` avg ops).
  - **Open-world diversity:** All 6 runs selected 6 distinct non-templated worlds (catalogue indexes, inspection desk, park territories, double-entry field register, projection workbench, two-sided query ledger) and logged 4 honest `ToolRequest`s (3 Terra, 1 Astra).

## Repository Layout

- `schemas/` — Versioned v1.0.0 JSON schemas (`ProofRecord`, `RepresentationProposal`, `RenderPlan`, `ToolRequest`, `ValidationReport`).
- `corpus/` — 3 SHA-256-verified Mathlib4 `ProofRecord`s, `manifest.json`, `reviewed_baselines.json`, and `qwen_failed_baseline.json`.
- `backend/` — Zero-dependency Python server (`server.py`), deterministic validator (`validator.py`), v1 SVG tool registry (`renderer_spec.py`), planner/replay adapter (`planner.py`), readable ≤ 2-page PDF paper compiler (`paper_builder.py`), analyzer (`analyze_runs.py`), and `tests/`.
- `frontend/` — Modular web workbench (`index.html`, `styles.css`, `app.js`, `svg_renderer.js`) using bundled `Libron` fonts.
- `papers/` — 6 compiled readable ≤ 2-page A4 mathematical papers (`papers/<proofId>/<model>.pdf` and `.html`) + `manifest.json`.
- `runs/` — 6 immutable real model runs (`runs/<proofId>/<model>.json`), `summary.json`, and `study_responses/` (gitignored for raw participant logs).
- `presentation/` — Proposal and Demo/Results slide generators, PowerPoint/PDF exports, and `assets/`.

## Generative AI Use Disclosure

- **25–29 October 2026:** Codex assisted with reviewing course materials, literature synthesis, research planning, and generating the initial proposal presentation.
- **5 December 2026:** `GPT-6.2 Astra (xhigh)` and `GPT-6.1 Terra (medium)` served as the experimental subject models generating the 6 isolated proof-explanation runs and 1 bounded schema repair in `runs/`. `Qwen3.5-0.8B` was documented qualitatively as a failed baseline. Gemini 4 Neon assisted with implementing the prototype (`schemas/`, `corpus/`, `backend/`, `frontend/`), running automated validation/tests, and building the 10-slide Demo & Results deck. All Mathlib4 source declarations are verbatim from pinned commit `c2eaf807294d861704d89fbb9b72dba704741f0a`, and all quantitative results come deterministically from `runs/summary.json`.

## Development Milestones & Task Allocation

- **25 October 2026:** Initial research analysis, proposal outline, local skills, and private repository setup.
- **26–29 October 2026:** Condensed proposal presentation (3 main slides + sources) finalized for Oct 28/30 talks; development roadmap drafted.
- **5–7 December 2026:** Implemented end-to-end **Proof Explanation Studio** prototype (`schemas/`, `corpus/`, `backend/`, `frontend/`), pinned 3-tier compact Mathlib4 ladder, documented `Qwen3.5-0.8B` baseline disqualification, executed 6 controlled isolated runs (`GPT-6.1 Terra medium` vs. `GPT-6.2 Astra xhigh`) + 1 bounded schema repair, compiled 6 monochrome ≤ 2-page Computer Modern LaTeX PDFs, passed `7/7` automated tests, built custom Three.js WebGL 3D math sculptures & Python radial telemetry gauges, and exported & validated the 9-slide Demo & Results presentation (`proof-explanation-studio-demo-results.pptx` + `.pdf`) for December 7.
- **Next milestones:** Dec 9/11 presentation; Dec 12–18 consenting human pilot & blind 0–6 scoring; Dec 23 23:59 final academic report & repository submission.
- **Team task allocation (record member names before final submission):** Member A — formal proof selection, Mathlib4 provenance/mathematical review, and blind rubric scoring; Member B — planner/validator contracts, interactive SVG studio, study instrumentation, and benchmark analysis; Shared — human pilot execution, slides, and final report. Keep raw identifying participant data and API keys out of Git.
