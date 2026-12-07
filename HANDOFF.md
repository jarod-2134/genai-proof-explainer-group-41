# Handoff Guide for Continuation (Gemini 4 Neon / Teammates)

Last updated: **7 December 2026**.  
Private GitHub repository: `https://github.com/jarod-2134/genai-proof-explainer` (`private: true`, default branch `main`).

This document contains everything another Gemini 4 Neon session (or team member) needs to immediately understand the project state, user design decisions, measured findings, commands, and remaining deliverables without re-discovering context.

---

## 1. Project Context & Course Deadlines (Leiden University · 4036GENAIY)

- **Project:** **Proof Explanation Studio** — a Creativity Support Tool (CST) that transforms existing, formally checked **Lean 4 proofs** into:
  1. **Formal, readable academic mathematical papers (strictly ≤ 2 pages A4 PDF)** typeset in pure black-and-white Computer Modern / KaTeX LaTeX style; and
  2. **Interactive, grounded visual explanations** (deterministic v1 SVG renderer with bidirectional Lean↔SVG hover highlighting, step walkthroughs, assumption probes, validation gating, and preserved `ToolRequest` capability gaps).
- **Primary Research Question:** *Can an LLM find an optimal, mathematically faithful explanation of a checked Lean 4 proof for a specific reader — and how do model scale and reasoning effort change fidelity from trivial to professor-level proofs?*
- **Course Deadlines:**
  - **7 December 2026 (30%):** Submit Demo & Results slides (`presentation/proof-explanation-studio-demo-results.pptx` / `.pdf`) — **complete and QA-verified**.
  - **9 & 11 December 2026:** Live presentation and prototype walkthrough.
  - **23 December 2026 at 23:59 (50%):** Final academic research paper + Git repository with full commit history, README run instructions, milestones, task allocation, and transparent AI-use reflection.
- **Course Rubric Reference:** See `docs/research-plan.md`, `docs/development-guide.md`, and the required final report sections (Project Aims, Background Research, Implementation, Example Outputs, Reflection & Future Work, AI Use Reflection).

---

## 2. Settled User Decisions & Constraints

Follow these exact preferences already confirmed by the user:

1. **Three-Tier Compact Proof Ladder (all ≤ 9 lines of Lean 4 to avoid examination fatigue):**
   Pinned verbatim to `leanprover-community/mathlib4` commit `c2eaf807294d861704d89fbb9b72dba704741f0a` (Apache-2.0):
   - **Tier 1 · Trivial (2 lines):** `Set.compl_union` (`corpus/tier1_compl_union.proof.json`) — De Morgan's law via opaque 1-word `compl_sup` delegation.
   - **Tier 2 · College-Hard (8 lines):** `intermediate_value_univ₂` (`corpus/tier2_ivt_preconnected.proof.json`) — Intermediate Value Theorem via `PreconnectedSpace` closed-set covering (`isClosed_le`, `le_total`, `le_antisymm`), *without* bisection or suprema.
   - **Tier 3 · Professor-Hard (9 lines):** `isCompact_pi_infinite` (`corpus/tier3_tychonoff_ultrafilter.proof.json`) — Tychonoff's theorem via ultrafilter pushforward (`Ultrafilter.map`), `nhds_pi`/`le_pi`, and the Axiom of Choice (`choose`).
2. **Controlled Model Comparison:**
   - **`GPT-6.1 Terra (medium)`** vs. **`GPT-6.2 Astra (xhigh)`** — used *only* as isolated experimental subject models to generate proof runs (`runs/<proofId>/<model>.json`) and formal manuscripts (`runs/<proofId>/<model>.paper.json`).
   - Build code, tests, typesetter, and slides directly rather than delegating engineering to those models.
3. **Disqualified Small Baseline (`Qwen3.5-0.8B`):**
   - Explicitly suggested on page 3 of the course brief as a laptop-scale model; documented in `corpus/qwen_failed_baseline.json` and Slide 05 as a **qualitative failed baseline** because it was useless on Tier 2–3 Lean proofs and unfair to the research goal. Do **not** fabricate numeric metrics for it.
4. **Formal Academic Paper Output (Strictly ≤ 2 Pages PDF):**
   - The user explicitly rejected colorful diagram-box PDFs ("funny colour maps") and asked for **normal, formal, academic mathematical proofs with actual writing**.
   - `backend/paper_builder.py` renders pure black-and-white Computer Modern / KaTeX LaTeX-style A4 papers (`papers/<proofId>/<model>.pdf` and `.html`) from the dedicated manuscripts in `runs/<proofId>/<model>.paper.json`: centered title, indented Abstract, Preliminaries, italicized Theorem 1 & Lemma 1, continuous justified Proof with displayed equations and tombstone `□`, counterexample Remarks, `booktabs` Lean 4 alignment table, and numbered `[1]` References.
   - Studio Explorer (`frontend/app.js`) defaults directly to the **Formal Paper (2 pp)** view, with **Interactive Visuals** as a secondary toggle.

---

## 3. Repository Architecture & File Map

```text
schemas/
  proof_record.schema.json            # Versioned 1.0.0 contract for immutable ProofRecords
  representation_proposal.schema.json # Open-world proposal, correspondence, claims, provenance, limits
  render_plan.schema.json             # Safe v1 SVG operations, steps, and interactive probes
  tool_request.schema.json            # Preserved capability gaps outside v1 SVG tools
  validation_report.schema.json       # Deterministic validator output contract
corpus/
  manifest.json                       # Pinned Mathlib4 commit & 3-tier index
  tier1_compl_union.proof.json        # SHA-256 hashed ProofRecord (2 lines)
  tier2_ivt_preconnected.proof.json   # SHA-256 hashed ProofRecord (8 lines)
  tier3_tychonoff_ultrafilter.proof.json # SHA-256 hashed ProofRecord (9 lines)
  reviewed_baselines.json             # Reviewed text baselines + 0-6 blind rubric questions
  qwen_failed_baseline.json           # Documented Qwen3.5-0.8B baseline disqualification
backend/
  schemas.py                          # Canonical SHA-256 hashing & immutable corpus loader
  renderer_spec.py                    # 8 general v1 SVG primitives (frame, region, point, curve, arrow, text, badge, group)
  validator.py                        # Deterministic hash, schema, ref ID, scope, quantifier, tool & probe gate
  planner.py                          # Run loader, summary metrics aggregator, OpenAI-compatible API / replay adapter
  paper_builder.py                    # Monochrome LaTeX/KaTeX Computer Modern <=2-page PDF & HTML compiler
  analyze_runs.py                     # CLI validator/summarizer -> runs/summary.json
  server.py                           # Zero-dependency Python HTTP + JSON API server (serves frontend + papers)
  tests/
    test_validator_and_api.py         # Hash verification, fault/scope-leak rejection, HTTP API & consent gate
    test_svg_layouts.py               # All 6 effective RenderPlans valid & in-bounds
    test_paper_builder.py             # All 6 PDFs exist, <=2 pages, KaTeX rendered, HTTP 200 endpoints
frontend/
  index.html, styles.css, app.js      # 4-mode Studio (Explorer [Formal Paper + Visuals], Astra vs Terra, Qwen Case, Human Study)
  svg_renderer.js                     # Declarative SVG engine with multipage step handling & hover cross-highlighting
  vendor/katex/                       # Offline KaTeX CSS/JS + Computer Modern WOFF2/TTF fonts
runs/
  summary.json                        # Auto-computed quantitative summary across all 6 visual/interactive runs
  tier1_compl_union/
    gpt-6.1-terra-medium.json         # Interactive run (6 raw probe errors in v1/v2 + repairedDraft -> 0 err)
    gpt-6.1-terra-medium.paper.json   # Formal academic manuscript (646 words)
    gpt-6.2-astra-xhigh.json          # Interactive run (0 err, 11->24 ops)
    gpt-6.2-astra-xhigh.paper.json    # Formal academic manuscript (556 words)
  tier2_ivt_preconnected/
    gpt-6.1-terra-medium.json         # Interactive run (0 err, 14->16 ops)
    gpt-6.1-terra-medium.paper.json   # Formal academic manuscript (671 words)
    gpt-6.2-astra-xhigh.json          # Interactive run (0 err, 12->25 ops, multipage 3-page register)
    gpt-6.2-astra-xhigh.paper.json    # Formal academic manuscript (618 words)
  tier3_tychonoff_ultrafilter/
    gpt-6.1-terra-medium.json         # Interactive run (0 err, 87.5% expr cov., missed expr_product_set)
    gpt-6.1-terra-medium.paper.json   # Formal academic manuscript (760 words)
    gpt-6.2-astra-xhigh.json          # Interactive run (0 err, 100% expr cov., 16->26 ops, 3 probes)
    gpt-6.2-astra-xhigh.paper.json    # Formal academic manuscript (681 words)
  study_responses/                    # Anonymized human-study JSON exports (*.json gitignored!)
papers/
  manifest.json                       # Page count & build verification for all 6 compiled PDFs
  <proofId>/<model>.pdf & .html       # 6 compiled pure-monochrome 2-page A4 academic math papers (all scale=1.0)
presentation/
  three_studio.html                   # Custom Three.js WebGL + GLSL crimson-smoke & UnrealBloomPass 3D math studio
  render_3d_scenes.mjs                # Headless Chrome 3D capture pipeline -> assets/rendered/three-*.jpg
  render_telemetry.py                 # 4x supersampled crimson/alabaster radial gauges & gallery PDF frames
  capture_studio_artifacts.mjs        # Captures unedited Studio UI & Terra vs. Astra SVG outputs -> assets/rendered/
  build_demo_results.cjs              # 9-slide Alabaster/Obsidian/Crimson non-redundant Demo & Results generator
  export_demo_results.ps1             # Windows PowerPoint COM PDF/PNG export & automated text-box overflow checker
  proof-explanation-studio-demo-results.pptx / .pdf # Ready Dec 7 submission (9 slides, 0 overflow, OOXML validated)
  assets/                             # Bundled Libron fonts, paper-tychonoff-p1/p2.png, and rendered/ 3D + UI + telemetry assets
docs/
  research-plan.md, development-guide.md, proposal-outline.md, skills.md
```

---

## 4. Measured Technical Results Already Recorded

From `runs/summary.json` (6 isolated visual/grounding runs + 1 bounded repair) and `papers/manifest.json` (6 isolated academic manuscripts):

- **Deterministic Gate Pass Rate (Interactive Runs):**
  - `GPT-6.2 Astra (xhigh)`: **3/3** first-pass (0 errors, 0 warnings across all 3 tiers).
  - `GPT-6.1 Terra (medium)`: **2/3** first-pass (Tier 1 omitted singular `proofRef` on 6 probe options → blocked by validator → rescued to **3/3** via bounded 1-step schema repair stored in `repairedDraft`).
- **Formal Expression Coverage:** Astra **100%** across all tiers vs. Terra **95.8%** avg (missed `expr_product_set` on Tier 3 Tychonoff: 87.5%).
- **Self-Critique Revision Expansion (`v1 → v2`):** Astra **+92%** (`13.0 → 25.0` avg SVG ops) vs. Terra **+10%** (`13.3 → 14.7` avg SVG ops).
- **Formal 2-Page Academic Papers:** All **6 / 6** compiled cleanly via headless Edge/Chrome + KaTeX Computer Modern at `scale=1.0`, strictly **2 pages A4** each, zero raw `$$` delimiters, zero corrupted glyphs.

---

## 5. Local Setup & Verification Commands

- **Core server & tests:** Python 3.10+ standard library only (`python -m backend.server`).
- **PDF compilation & PDF unit tests:** requires `pymupdf` (`pip install -r requirements-dev.txt`) and Microsoft Edge or Google Chrome installed locally (auto-detected by `backend/paper_builder.py`).
- **Presentation rebuild:** Node.js 18+ (`cd presentation && npm ci`) + Microsoft PowerPoint on Windows.

```powershell
# Launch local Studio (http://127.0.0.1:8000)
python -m backend.server --host 127.0.0.1 --port 8000

# Recompute runs/summary.json from runs/
python -m backend.analyze_runs

# Recompile all 6 <=2-page LaTeX-style PDFs into papers/
python -m backend.paper_builder

# Run full automated test suite (7/7 passing as of 2026-12-07)
python -m unittest discover -s backend/tests -v
```

---

## 6. Recommended Next Steps for the Next Neon Session

1. **Before Dec 7 / Dec 9–11 Demo:**
   - Ask the user for actual team member names & task split and update the footer of `README.md` (and Slide 01 of `presentation/build_demo_results.cjs` if they want names on the cover).
   - Optionally practice/verify the live demo flow: `Studio Explorer` (Formal Paper + Download PDF + switch to Interactive Visuals + "Test live validator rejection") → `Astra vs. Terra` → `Qwen3.5-0.8B Case` → `Human Study`.
2. **Dec 12–18 — Human Pilot & Expert Mathematical Review:**
   - Run consenting participants (students + any available faculty) through the built-in **Human Study** tab (`Arms A / B / C` counterbalanced across Reviewed Text, Terra, and Astra; note the Human Study tab currently renders the interactive SVG condition — consider adding a toggle or variant to also test the **2-page formal PDF paper** condition if the user wants human evaluation directly on the printed/typeset 2-page papers!).
   - Perform blind 0–6 scoring (`Assumptions 0–2`, `Key Inference 0–2`, `Transfer 0–2`) on saved JSONs in `runs/study_responses/`, keeping `confidence_1_to_5` and `clarity_preference_1_to_5` strictly separate.
   - Perform an expert mathematical fidelity audit comparing the 6 formal manuscripts (`runs/*/*.paper.json`) — e.g., checking clarity, counterexample rigor, and Lean fidelity between Terra (medium) and Astra (xhigh).
3. **Dec 19–23 — Final Academic Report (50% of grade, due Dec 23 at 23:59):**
   - Draft the final academic paper following the exact rubric on pp. 7–8 of the course brief:
     - *Project Aims* (problem, creative activity, personas, Shneiderman/Nakakoji CST framing)
     - *Background Research* (Paperproof, ProofWidgets4, LeanTutor, Gentner, Ainsworth, ProTeGi, TextGrad)
     - *Implementation* (3-tier Mathlib4 corpus, contracts, deterministic validator + 1-step repair, interactive SVG studio, monochrome Computer Modern ≤ 2-page PDF compiler)
     - *Example Outputs & Evaluation* (Qwen3.5-0.8B failure case, Terra vs. Astra quantitative + qualitative results, formal 2-page PDF excerpts, and real human pilot outcomes — or honest non-claim if recruitment is small)
     - *Reflection, Limitations & Future Work* (cached Mathlib4 vs live InfoTree, capacity floor, logged ToolRequests, tangible pieces)
     - *Generative AI Use Reflection* (honest critical reflection on Gemini 4 Neon, Codex, GPT-6.2 Astra, GPT-6.1 Terra, and Qwen3.5-0.8B).
   - Keep commits small and clean throughout so Git commit history satisfies the course deliverable requirement.
