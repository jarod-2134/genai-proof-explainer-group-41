# AGENTS.md — Proof Explanation Studio (4036GENAIY)

Read [HANDOFF.md](HANDOFF.md) first when resuming this repository in a fresh session.

## Non-Negotiable Project Invariants
1. **Fixed mathematics, open explanations:** Never modify pinned Lean 4 source strings in `corpus/*.proof.json` without updating their canonical SHA-256 `proofHash` via `backend/schemas.py`. Every theorem is verbatim Mathlib4 commit `c2eaf807294d861704d89fbb9b72dba704741f0a`.
2. **Formal academic PDFs must stay monochrome and ≤ 2 pages:** `papers/<proofId>/<model>.pdf` must look like genuine black-and-white LaTeX/Computer Modern mathematics papers (no colored boxes, pastel pills, or informal diagrams), generated from the dedicated formal manuscripts (`runs/<proofId>/<model>.paper.json`) via `backend/paper_builder.py` and verified `<= 2` pages with `pymupdf`.
3. **Scientific honesty & zero fabricated data:**
   - Never fabricate human-study scores before consenting sessions are collected.
   - `Qwen3.5-0.8B` (`corpus/qwen_failed_baseline.json`) is a qualitatively disqualified baseline (suggested in the course brief p. 3, unusable on Tier 2–3 proofs); never invent numeric benchmark scores for it.
   - Preserve raw validation errors in `runs/tier1_compl_union/gpt-6.1-terra-medium.json` (`initialDraft` & `revisedDraft` keep 6 raw `UNKNOWN_PROBE_PROOF_REF` errors; `repairedDraft` holds the bounded 1-step repair).
   - Keep `runs/study_responses/*.json`, `.env`, API keys, and course PDFs out of Git.
4. **Model roles:** `GPT-6.1 Terra (medium)` and `GPT-6.2 Astra (xhigh)` are the controlled experimental subject models generating isolated artifacts in `runs/`. Code, tests, typesetter, and slide updates are authored directly.

## Quick Verification Commands
```powershell
python -m backend.analyze_runs
python -m backend.paper_builder
python -m unittest discover -s backend/tests -v
python -m backend.server --host 127.0.0.1 --port 8000
```
For the 11-slide Demo & Results deck (Windows PowerPoint + Node.js):
```powershell
cd presentation
npm run build:demo
powershell -ExecutionPolicy Bypass -File .\export_demo_results.ps1
```
