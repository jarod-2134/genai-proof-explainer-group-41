"""LaTeX-style formal academic mathematical paper & <=2-page A4 PDF typesetter."""
from __future__ import annotations

import html
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Any

from .planner import list_saved_runs
from .schemas import ROOT_DIR, load_proof

PAPERS_DIR = ROOT_DIR / "papers"
KATEX_DIR = ROOT_DIR / "frontend" / "vendor" / "katex"


def _e(val: Any) -> str:
    return html.escape(str(val if val is not None else ""), quote=True)


def _format_prose(val: Any) -> str:
    """Escape HTML while preserving LaTeX $...$ / $$...$$ for KaTeX and converting `code` ticks."""
    text = _e(val)
    # Convert markdown inline code `foo` outside math cleanly to monospace <code>
    text = re.sub(r"`([^`]+)`", r"<code>\1</code>", text)
    return text


def _fallback_paper_from_run(proof: dict[str, Any], run: dict[str, Any]) -> dict[str, Any]:
    """Build a formal fallback manuscript structure if a dedicated .paper.json is absent."""
    eff = run.get("repairedDraft") or run["revisedDraft"]
    prop = eff["proposal"]
    plan = eff["renderPlan"]
    proof_paras = [st.get("caption", "") for st in plan.get("steps", []) if st.get("caption")]
    return {
        "title": proof["title"],
        "runningHead": proof["source"]["declarationName"],
        "abstract": f"{prop.get('narrativeSummary', '')} {prop.get('coreInsight', '')}".strip(),
        "sections": [
            {
                "heading": "1. Preliminaries",
                "paragraphs": [f"Target context: {proof['learnerBrief']['goal']}"],
            }
        ],
        "theorem": {
            "label": "Theorem 1",
            "attribution": f"Mathlib4, {proof['source']['declarationName']}",
            "statement": proof["expressions"][-1]["leanType"],
            "displayFormula": "",
        },
        "lemmas": [],
        "proof": {"paragraphs": proof_paras},
        "remarks": [
            {
                "label": "Remark 1",
                "title": "Scope and Assumptions",
                "body": " ".join(prop.get("limits", [])),
            }
        ],
        "formalAlignment": [
            {
                "leanLines": f"L{ev['lineNumber']}",
                "leanTactic": ev["tactic"],
                "paperStep": ev["goalAfter"],
            }
            for ev in proof.get("events", [])
        ],
        "references": [
            f"The mathlib Community, Mathlib4 ({proof['source']['filePath']}, commit {proof['source']['commitSha'][:8]})."
        ],
    }


def build_paper_html(
    proof: dict[str, Any],
    run: dict[str, Any],
    compact_scale: float = 1.0,
    embed_file_assets: bool = True,
) -> str:
    """Typeset a pure black-and-white LaTeX-authentic academic math paper (HTML + KaTeX)."""
    paper = run.get("academicPaper") or _fallback_paper_from_run(proof, run)
    model_pretty = f"{run['modelId']} ({run['reasoningEffort']} reasoning)"
    tier_label = (
        "Tier 1 (Elementary Set Theory)"
        if proof["tier"] == 1
        else "Tier 2 (Order Topology)"
        if proof["tier"] == 2
        else "Tier 3 (General Topology)"
    )

    if embed_file_assets:
        katex_css = (KATEX_DIR / "katex.min.css").resolve().as_uri()
        katex_js = (KATEX_DIR / "katex.min.js").resolve().as_uri()
        autorender_js = (KATEX_DIR / "auto-render.min.js").resolve().as_uri()
        cm_reg = (KATEX_DIR / "fonts" / "KaTeX_Main-Regular.woff2").resolve().as_uri()
        cm_bold = (KATEX_DIR / "fonts" / "KaTeX_Main-Bold.woff2").resolve().as_uri()
        cm_ital = (KATEX_DIR / "fonts" / "KaTeX_Main-Italic.woff2").resolve().as_uri()
        cm_bi = (KATEX_DIR / "fonts" / "KaTeX_Main-BoldItalic.woff2").resolve().as_uri()
    else:
        katex_css = "/vendor/katex/katex.min.css"
        katex_js = "/vendor/katex/katex.min.js"
        autorender_js = "/vendor/katex/auto-render.min.js"
        cm_reg = "/vendor/katex/fonts/KaTeX_Main-Regular.woff2"
        cm_bold = "/vendor/katex/fonts/KaTeX_Main-Bold.woff2"
        cm_ital = "/vendor/katex/fonts/KaTeX_Main-Italic.woff2"
        cm_bi = "/vendor/katex/fonts/KaTeX_Main-BoldItalic.woff2"

    # Sections before main theorem
    intro_sections_html = []
    for sec in paper.get("sections", []):
        paras = "".join(f"<p>{_format_prose(p)}</p>" for p in sec.get("paragraphs", []))
        intro_sections_html.append(f'<section class="academic-sec"><h2>{_format_prose(sec.get("heading", ""))}</h2>{paras}</section>')

    # Theorem block
    thm = paper.get("theorem") or {}
    thm_attr = f' <span class="thm-attr">({_format_prose(thm["attribution"])})</span>' if thm.get("attribution") else ""
    thm_disp = (
        f'<div class="display-math">$${thm["displayFormula"]}$$</div>'
        if thm.get("displayFormula")
        else ""
    )

    # Lemmas
    lemmas_html = []
    for lem in paper.get("lemmas", []) or []:
        ltitle = f' <span class="thm-attr">({_format_prose(lem["title"])})</span>' if lem.get("title") else ""
        lproof = (
            f'<div class="lemma-proof"><span class="proof-head">Proof.</span> '
            f'{_format_prose(lem["proof"])}<span class="qed-inline">&#x25A1;</span></div>'
            if lem.get("proof")
            else ""
        )
        lemmas_html.append(
            f'<div class="theorem-env">'
            f'<span class="thm-head">{_e(lem.get("label", "Lemma"))}{ltitle}.</span> '
            f'<span class="thm-body">{_format_prose(lem.get("statement", ""))}</span>'
            f"</div>{lproof}"
        )

    # Main proof paragraphs
    proof_paras = (paper.get("proof") or {}).get("paragraphs", []) or []
    proof_html_parts = []
    for idx, para in enumerate(proof_paras):
        lead = '<span class="proof-head">Proof.</span> ' if idx == 0 else ""
        tail = '<span class="qed-mark" aria-label="Q.E.D.">&#x25A1;</span>' if idx == len(proof_paras) - 1 else ""
        cls = "first-para" if idx == 0 else ""
        proof_html_parts.append(f'<p class="{cls}">{lead}{_format_prose(para)}{tail}</p>')

    # Remarks
    remarks_html = []
    for rem in paper.get("remarks", []) or []:
        rtitle = f' ({_format_prose(rem["title"])})' if rem.get("title") else ""
        remarks_html.append(
            f'<p class="remark-env"><span class="remark-head">{_e(rem.get("label", "Remark"))}{rtitle}.</span> '
            f'{_format_prose(rem.get("body", ""))}</p>'
        )

    # Formal alignment booktabs table
    align_rows = []
    for row in paper.get("formalAlignment", []) or []:
        align_rows.append(
            f"<tr>"
            f'<td class="col-lines">{_e(row.get("leanLines", ""))}</td>'
            f'<td class="col-tactic"><code>{_e(row.get("leanTactic", ""))}</code></td>'
            f'<td>{_format_prose(row.get("paperStep", ""))}</td>'
            f"</tr>"
        )

    # Numbered References
    refs_html = "".join(
        f'<li><span class="ref-num">[{i}]</span> {_format_prose(ref)}</li>'
        for i, ref in enumerate(paper.get("references", []) or [], start=1)
    )

    base_pt = round(9.6 * compact_scale, 2)
    h1_pt = round(14.6 * compact_scale, 2)
    h2_pt = round(10.6 * compact_scale, 2)
    margin_v = round(13.5 * compact_scale, 1)
    margin_h = round(16.5 * compact_scale, 1)

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>{_e(paper.get('title', proof['title']))}</title>
<link rel="stylesheet" href="{katex_css}"/>
<style>
@font-face {{
  font-family: "CMUSerif";
  src: url("{cm_reg}") format("woff2");
  font-weight: 400;
  font-style: normal;
}}
@font-face {{
  font-family: "CMUSerif";
  src: url("{cm_bold}") format("woff2");
  font-weight: 700;
  font-style: normal;
}}
@font-face {{
  font-family: "CMUSerif";
  src: url("{cm_ital}") format("woff2");
  font-weight: 400;
  font-style: italic;
}}
@font-face {{
  font-family: "CMUSerif";
  src: url("{cm_bi}") format("woff2");
  font-weight: 700;
  font-style: italic;
}}
@page {{
  size: A4 portrait;
  margin: {margin_v}mm {margin_h}mm {margin_v}mm {margin_h}mm;
}}
* {{ box-sizing: border-box; }}
html, body {{
  margin: 0;
  padding: 0;
  background: #FFFFFF;
  color: #111111;
  font-family: "CMUSerif", "Cambria", "Times New Roman", Georgia, serif;
  font-size: {base_pt}pt;
  line-height: 1.38;
  text-rendering: optimizeLegibility;
}}
.manuscript {{
  max-width: 177mm;
  margin: 0 auto;
}}
.running-head {{
  display: flex;
  justify-content: space-between;
  font-size: 7.4pt;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #444444;
  border-bottom: 0.5pt solid #222222;
  padding-bottom: 2.5pt;
  margin-bottom: 10pt;
}}
header.title-block {{
  text-align: center;
  margin-bottom: 9pt;
}}
header.title-block h1 {{
  margin: 0 0 4pt;
  font-size: {h1_pt}pt;
  font-weight: 700;
  line-height: 1.18;
  color: #000000;
}}
.author-line {{
  font-size: 8.8pt;
  color: #222222;
  margin: 0 0 2pt;
}}
.date-line {{
  font-size: 8.1pt;
  color: #444444;
  font-style: italic;
  margin: 0;
}}
.abstract {{
  margin: 7pt 12mm 9pt;
  font-size: {round(base_pt * 0.90, 2)}pt;
  line-height: 1.34;
  text-align: justify;
  hyphens: auto;
}}
.abstract-title {{
  text-align: center;
  font-weight: 700;
  font-size: 8.4pt;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  margin-bottom: 3pt;
}}
h2 {{
  margin: 9pt 0 4pt;
  font-size: {h2_pt}pt;
  font-weight: 700;
  color: #000000;
  break-after: avoid;
}}
p {{
  margin: 0 0 4.5pt;
  text-align: justify;
  hyphens: auto;
}}
.academic-sec p + p,
.proof-block p:not(.first-para) {{
  text-indent: 1.4em;
}}
.theorem-env {{
  margin: 6pt 0 5pt;
  text-align: justify;
  hyphens: auto;
  break-inside: avoid;
}}
.thm-head {{
  font-weight: 700;
  font-style: normal;
  color: #000000;
}}
.thm-attr {{
  font-weight: 400;
  font-style: normal;
}}
.thm-body {{
  font-style: italic;
}}
.thm-body .katex {{
  padding: 0 0.08em;
}}
.display-math {{
  margin: 4pt 0 5pt;
  text-align: center;
  font-style: normal;
}}
.proof-block {{
  margin: 5pt 0 7pt;
}}
.lemma-proof {{
  margin: 0 0 6pt;
  text-align: justify;
  hyphens: auto;
  font-size: {round(base_pt * 0.95, 2)}pt;
}}
.proof-head {{
  font-style: italic;
  font-weight: 400;
  color: #000000;
}}
.qed-mark {{
  float: right;
  font-size: 9.5pt;
  line-height: 1.2;
  margin-left: 8pt;
}}
.qed-inline {{
  float: right;
  font-size: 8.8pt;
  margin-left: 6pt;
}}
.remark-env {{
  margin: 4pt 0 5pt;
  text-align: justify;
  hyphens: auto;
}}
.remark-head {{
  font-style: italic;
  font-weight: 700;
}}
.lean-appendix {{
  margin-top: 7pt;
  break-inside: avoid;
}}
.lean-caption {{
  font-size: 8.2pt;
  font-weight: 700;
  margin-bottom: 2.5pt;
}}
pre.lean-listing {{
  margin: 0 0 5pt;
  padding: 4.5pt 7pt;
  border-top: 0.75pt solid #111111;
  border-bottom: 0.75pt solid #111111;
  background: #FFFFFF;
  font-family: "Cascadia Code", "Consolas", "Courier New", monospace;
  font-size: 7.4pt;
  line-height: 1.34;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}}
table.booktabs {{
  width: 100%;
  border-collapse: collapse;
  font-size: 7.7pt;
  line-height: 1.28;
  border-top: 0.8pt solid #111111;
  border-bottom: 0.8pt solid #111111;
  margin-bottom: 6pt;
}}
table.booktabs thead th {{
  text-align: left;
  font-weight: 700;
  padding: 2.5pt 4pt;
  border-bottom: 0.45pt solid #222222;
}}
table.booktabs tbody td {{
  padding: 2.2pt 4pt;
  vertical-align: top;
}}
.col-lines {{
  width: 11%;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}}
.col-tactic {{
  width: 34%;
}}
code {{
  font-family: "Cascadia Code", "Consolas", "Courier New", monospace;
  font-size: 7.3pt;
}}
.refs-list {{
  list-style: none;
  margin: 2pt 0 6pt;
  padding: 0;
  font-size: 7.8pt;
  line-height: 1.3;
}}
.refs-list li {{
  display: grid;
  grid-template-columns: 18pt 1fr;
  margin-bottom: 2.2pt;
  align-items: baseline;
}}
.ref-num {{
  font-variant-numeric: tabular-nums;
}}
.footnote-rule {{
  border: none;
  border-top: 0.45pt solid #444444;
  width: 38%;
  margin: 6pt 0 3pt;
}}
.footnote {{
  font-size: 7.1pt;
  color: #333333;
  line-height: 1.28;
  text-align: justify;
}}
.katex {{
  font-size: 1.0em;
}}
.katex-display {{
  margin: 0.4em 0 !important;
}}
</style>
</head>
<body>
<article class="manuscript">
  <div class="running-head">
    <span>{_e(paper.get('runningHead', proof['source']['declarationName']))}</span>
    <span>{_e(tier_label)} · Mathlib4 ({_e(proof['source']['commitSha'][:7])})</span>
  </div>

  <header class="title-block">
    <h1>{_format_prose(paper.get('title', proof['title']))}</h1>
    <p class="author-line">Formal Exposition Generated by {_e(model_pretty)} from Lean 4</p>
    <p class="date-line">Source: <code>{_e(proof['source']['filePath'])}</code> (lines {proof['source']['lineStart']}–{proof['source']['lineEnd']}, {proof['leanLineCount']} lines) · Axioms: <code>{_e(', '.join(proof['verification']['axioms']))}</code></p>
  </header>

  <section class="abstract">
    <div class="abstract-title">Abstract</div>
    <p style="margin:0;">{_format_prose(paper.get('abstract', ''))}</p>
  </section>

  {''.join(intro_sections_html)}

  <section class="main-result">
    <h2>2. Main Result and Proof</h2>
    <div class="theorem-env">
      <span class="thm-head">{_e(thm.get('label', 'Theorem 1'))}{thm_attr}.</span>
      <span class="thm-body">{_format_prose(thm.get('statement', ''))}</span>
      {thm_disp}
    </div>
    {''.join(lemmas_html)}
    <div class="proof-block">
      {''.join(proof_html_parts)}
    </div>
  </section>

  <section class="remarks-sec">
    <h2>3. Remarks on Hypotheses and Scope</h2>
    {''.join(remarks_html)}
  </section>

  <section class="lean-appendix">
    <h2>4. Formal Lean 4 Source and Alignment</h2>
    <div class="lean-caption">Listing 1. Verbatim Lean 4 formalization ({_e(proof['source']['declarationName'])}, Mathlib4 commit <code>{_e(proof['source']['commitSha'][:8])}</code>).</div>
    <pre class="lean-listing">{_e(proof['leanCode'])}</pre>
    <table class="booktabs">
      <thead>
        <tr><th>Lines</th><th>Lean 4 Tactic / Term</th><th>Correspondence in the Exposition</th></tr>
      </thead>
      <tbody>
        {''.join(align_rows)}
      </tbody>
    </table>
  </section>

  <section class="refs-sec">
    <h2>References</h2>
    <ul class="refs-list">{refs_html}</ul>
  </section>

  <hr class="footnote-rule"/>
  <footer class="footnote">
    Compiled by Proof Explanation Studio (immutable source hash <code>{_e(proof['proofHash'][:22])}…</code>). Formal correctness of the underlying theorem rests on the pinned Mathlib4 source; natural-language mathematical prose was generated by {_e(model_pretty)} and remains subject to expert mathematical review and blinded human evaluation.
  </footer>
</article>

<script src="{katex_js}"></script>
<script src="{autorender_js}"></script>
<script>
if (typeof renderMathInElement === "function") {{
  renderMathInElement(document.body, {{
    delimiters: [
      {{ left: "$$", right: "$$", display: true }},
      {{ left: "$", right: "$", display: false }},
      {{ left: "\\\\(", right: "\\\\)", display: false }},
      {{ left: "\\\\[", right: "\\\\]", display: true }}
    ],
    throwOnError: false,
    strict: false
  }});
}}
</script>
</body>
</html>
"""


def _find_browser_binary() -> str:
    candidates = [
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        shutil.which("msedge") or "",
        shutil.which("chrome") or "",
        shutil.which("chromium") or "",
    ]
    for c in candidates:
        if c and Path(c).exists():
            return c
    raise RuntimeError("No Chromium/Edge binary found for headless PDF compilation.")


def _pdf_page_count(pdf_path: Path) -> int:
    import pymupdf

    with pymupdf.open(str(pdf_path)) as doc:
        return len(doc)


def compile_run_to_pdf(proof: dict[str, Any], run: dict[str, Any], out_pdf: Path, out_html: Path | None = None) -> dict[str, Any]:
    """Compile a run into a guaranteed <=2-page A4 black-and-white academic PDF."""
    browser = _find_browser_binary()
    out_pdf.parent.mkdir(parents=True, exist_ok=True)

    scales = [1.0, 0.95, 0.90, 0.85, 0.80, 0.75]
    chosen_scale = 1.0
    pages = 99

    with tempfile.TemporaryDirectory() as tmpdir:
        tmp_html = Path(tmpdir) / "paper.html"
        for scale in scales:
            chosen_scale = scale
            html_str = build_paper_html(proof, run, compact_scale=scale, embed_file_assets=True)
            tmp_html.write_text(html_str, encoding="utf-8")
            cmd = [
                browser,
                "--headless=new",
                "--disable-gpu",
                "--no-sandbox",
                "--no-pdf-header-footer",
                "--allow-file-access-from-files",
                "--virtual-time-budget=2500",
                f"--print-to-pdf={str(out_pdf.resolve())}",
                tmp_html.resolve().as_uri(),
            ]
            proc = subprocess.run(cmd, capture_output=True, text=True, timeout=35)
            if proc.returncode != 0 or not out_pdf.exists():
                raise RuntimeError(f"Headless PDF compile failed ({proc.returncode}): {proc.stderr}")
            pages = _pdf_page_count(out_pdf)
            if pages <= 2:
                break

    if out_html is not None:
        out_html.parent.mkdir(parents=True, exist_ok=True)
        out_html.write_text(
            build_paper_html(proof, run, compact_scale=chosen_scale, embed_file_assets=False),
            encoding="utf-8",
        )

    paper_title = (run.get("academicPaper") or {}).get("title") or proof["title"]
    return {
        "runId": run["runId"],
        "proofId": proof["proofId"],
        "modelId": run["modelId"],
        "reasoningEffort": run["reasoningEffort"],
        "paperTitle": paper_title,
        "hasDedicatedManuscript": bool(run.get("academicPaper")),
        "pdfPath": str(out_pdf.relative_to(ROOT_DIR)).replace("\\", "/"),
        "pageCount": pages,
        "scaleUsed": chosen_scale,
        "withinTwoPageLimit": pages <= 2,
    }


def build_all_papers() -> list[dict[str, Any]]:
    runs = list_saved_runs()
    results: list[dict[str, Any]] = []
    for run in runs:
        if "parseError" in run:
            continue
        proof = load_proof(run["proofId"], verify_hash=True)
        slug = f"{run['modelId']}-{run['reasoningEffort']}"
        out_pdf = PAPERS_DIR / proof["proofId"] / f"{slug}.pdf"
        out_html = PAPERS_DIR / proof["proofId"] / f"{slug}.html"
        meta = compile_run_to_pdf(proof, run, out_pdf, out_html)
        results.append(meta)
    manifest_path = PAPERS_DIR / "manifest.json"
    manifest_path.parent.mkdir(parents=True, exist_ok=True)
    manifest_path.write_text(json.dumps({"papers": results}, indent=2) + "\n", encoding="utf-8")
    return results


def main() -> None:
    results = build_all_papers()
    print(f"Compiled {len(results)} formal academic mathematical paper PDF(s):")
    for r in results:
        status = "OK (<=2 pp)" if r["withinTwoPageLimit"] else "OVER LIMIT!"
        print(
            f"  {r['pdfPath']:58s} | {r['pageCount']} pp | scale={r['scaleUsed']} | "
            f"manuscript={r['hasDedicatedManuscript']} | {status}"
        )


if __name__ == "__main__":
    main()
