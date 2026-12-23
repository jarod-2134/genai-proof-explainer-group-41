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

from .paper_figures import render_paper_figure
from .planner import list_saved_runs
from .schemas import ROOT_DIR, load_proof

PAPERS_DIR = ROOT_DIR / "papers"
DEMO_DIR = ROOT_DIR / "demo"
KATEX_DIR = ROOT_DIR / "frontend" / "vendor" / "katex"
LIVE_PAPER_PAGE_LIMIT = 3

MODEL_DISPLAY_NAMES: dict[str, str] = {
    "gpt-6.1-terra": "GPT-6.1 Terra",
    "gpt-6.2-astra": "GPT-6.2 Astra",
}

DEMO_PROOF_PREFIX: dict[str, str] = {
    "tier1_compl_union": "T1_DeMorgan",
    "tier2_ivt_preconnected": "T2_Preconnected_IVT",
    "tier3_tychonoff_ultrafilter": "T3_Tychonoff",
}

# Balanced deterministic blinding assignment matching Student Group 1 (T-A-T) & Group 2 (A-T-A)
# and Teacher Odd (A->B) & Even (B->A) counterbalancing.
BLINDING_MAP: dict[str, dict[str, str]] = {
    "tier1_compl_union": {
        "paper-a": "gpt-6.1-terra-medium",
        "paper-b": "gpt-6.2-astra-xhigh",
    },
    "tier2_ivt_preconnected": {
        "paper-a": "gpt-6.2-astra-xhigh",
        "paper-b": "gpt-6.1-terra-medium",
    },
    "tier3_tychonoff_ultrafilter": {
        "paper-a": "gpt-6.1-terra-medium",
        "paper-b": "gpt-6.2-astra-xhigh",
    },
}

FORBIDDEN_BLINDED_TOKENS = (
    "gpt-6.1",
    "gpt-6.2",
    "terra",
    "astra",
    "medium reasoning",
    "xhigh",
)


def format_model_display(model_id: str, effort: str) -> str:
    pretty = MODEL_DISPLAY_NAMES.get(model_id, model_id)
    return f"{pretty} ({effort} reasoning)"


def _render_numbered_lean_listing(proof: dict[str, Any]) -> str:
    """Render verbatim Lean 4 code with subtle right-aligned source line numbers."""
    line_start = int(proof["source"].get("lineStart") or 1)
    lines = proof["leanCode"].splitlines()
    rows = []
    for idx, line in enumerate(lines):
        ln = line_start + idx
        rows.append(
            f'<span class="lean-row"><span class="lean-ln">{ln}</span>'
            f'<span class="lean-txt">{_e(line)}</span></span>'
        )
    return "\n".join(rows)


def _e(val: Any) -> str:
    return html.escape(str(val if val is not None else ""), quote=True)


def _format_prose(val: Any) -> str:
    """Escape HTML while preserving LaTeX $...$ / $$...$$ for KaTeX and converting `code` ticks."""
    text = _e(val)
    # Convert markdown inline code `foo` outside math cleanly to monospace <code>
    text = re.sub(r"`([^`]+)`", r"<code>\1</code>", text)
    return text


def _insert_paper_figure(paper: dict, proof_html_parts: list[str]) -> None:
    figure = paper.get("figure")
    if not isinstance(figure, dict):
        return
    line, caption = figure.get("line"), figure.get("caption")
    if type(line) is not int or not isinstance(caption, str) or not caption.strip() or len(caption) > 280:
        return
    for index, row in enumerate(paper.get("formalAlignment", [])[:len(proof_html_parts)]):
        if row.get("leanLines") == line:
            break
    else:
        return
    try:
        svg = render_paper_figure(figure)
    except ValueError:
        return
    proof_html_parts[index] += (
        f'<figure class="paper-figure">{svg}<figcaption>'
        f'<strong>Figure 1.</strong> {_format_prose(caption.strip())} (Lean line {line})'
        '</figcaption></figure>'
    )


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
    blinded_label: str | None = None,
) -> str:
    """Typeset a pure black-and-white LaTeX-authentic academic math paper (HTML + KaTeX)."""
    paper = run.get("academicPaper") or _fallback_paper_from_run(proof, run)
    is_blinded = bool(blinded_label)
    is_submission = proof["source"].get("kind") == "submission"
    model_pretty = format_model_display(run["modelId"], run["reasoningEffort"])
    tier_label = (
        "Tier 1 (Elementary Set Theory)"
        if proof.get("tier") == 1
        else "Tier 2 (Order Topology)"
        if proof.get("tier") == 2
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
        proof_label = "Walkthrough." if is_submission else "Proof."
        lead = f'<span class="proof-head">{proof_label}</span> ' if idx == 0 else ""
        tail = '<span class="qed-mark" aria-label="Q.E.D.">&#x25A1;</span>' if not is_submission and idx == len(proof_paras) - 1 else ""
        cls = "first-para" if idx == 0 else ""
        proof_html_parts.append(f'<p class="{cls}">{lead}{_format_prose(para)}{tail}</p>')
    if is_submission:
        _insert_paper_figure(paper, proof_html_parts)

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
    source_label = (
        "Submitted Lean 4 · Kernel unchecked" if is_submission else
        f"{blinded_label} · {tier_label}" if is_blinded else
        f"{tier_label} · Mathlib4 ({proof['source']['commitSha'][:7]})"
    )
    axiom_note = "" if is_submission else " · Axioms: <code>" + _e(", ".join(proof["verification"]["axioms"])) + "</code>"
    listing_origin = (
        "submitted source" if is_submission else
        f"{_e(proof['source']['declarationName'])}, Mathlib4 commit <code>{_e(proof['source']['commitSha'][:8])}</code>"
    )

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
  @bottom-center {{
    content: counter(page);
    font-family: "CMUSerif", "Cambria", "Times New Roman", Georgia, serif;
    font-size: 8pt;
    color: #333333;
  }}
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
@media screen {{
  body {{ padding: clamp(12px, 4vw, 36px); }}
  .katex-display {{ overflow-x: auto; overflow-y: hidden; }}
  .running-head {{ flex-wrap: wrap; gap: 4px; }}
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
  padding: 4.5pt 6pt;
  border-top: 0.8pt solid #111111;
  border-bottom: 0.8pt solid #111111;
  background: #FFFFFF;
  font-family: "Cascadia Code", "Consolas", "Courier New", monospace;
  font-size: 7.3pt;
  line-height: 1.36;
  white-space: normal;
}}
.lean-row {{
  display: grid;
  grid-template-columns: 24pt 1fr;
  column-gap: 7pt;
  align-items: baseline;
}}
.lean-ln {{
  text-align: right;
  color: #666666;
  font-variant-numeric: tabular-nums;
  user-select: none;
  border-right: 0.4pt solid #CCCCCC;
  padding-right: 5pt;
}}
.lean-txt {{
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
.paper-figure {{
  margin: 8pt auto;
  max-width: 115mm;
  break-inside: avoid;
}}
.paper-figure svg {{ display: block; width: 100%; }}
.paper-figure svg text {{ fill: #111; }}
.paper-figure figcaption {{ margin-top: 3pt; font-size: .88em; }}
</style>
</head>
<body>
<article class="manuscript">
  <div class="running-head">
    <span>{_e(paper.get('runningHead', proof['source']['declarationName']))}</span>
    <span>{_e(source_label)}</span>
  </div>

  <header class="title-block">
    <h1>{_format_prose(paper.get('title', proof['title']))}</h1>
    <p class="author-line">{_e(f"Blinded Evaluation Manuscript — {blinded_label} · Formal Exposition from Lean 4" if is_blinded else f"Formal Exposition Generated by {model_pretty} from Lean 4")}</p>
    <p class="date-line">Source: <code>{_e(proof['source']['filePath'])}</code> (lines {proof['source']['lineStart']}–{proof['source']['lineEnd']}, {proof['leanLineCount']} lines){axiom_note}</p>
  </header>

  <section class="abstract">
    <div class="abstract-title">Abstract</div>
    <p style="margin:0;">{_format_prose(paper.get('abstract', ''))}</p>
  </section>

  {''.join(intro_sections_html)}

  <section class="main-result">
    <h2>{'1. Statement and Walkthrough' if is_submission else '2. Main Result and Proof'}</h2>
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

  <section class="remarks-sec"{' hidden' if is_submission and not remarks_html else ''}>
    <h2>{'2. Assumptions and Gaps' if is_submission else '3. Remarks on Hypotheses and Scope'}</h2>
    {''.join(remarks_html)}
  </section>

  <section class="lean-appendix">
    <h2>{f'{3 if remarks_html else 2}. Lean 4 Source and Alignment' if is_submission else '4. Formal Lean 4 Source and Alignment'}</h2>
    <div class="lean-caption">Listing 1. Verbatim Lean 4 formalization ({listing_origin}).</div>
    <pre class="lean-listing">{_render_numbered_lean_listing(proof)}</pre>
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
    {(
        f"Submitted source fingerprint <code>{_e(proof['proofHash'])}</code>. "
        "The Studio did not run Lean on this submission. The generated explanation requires mathematical review."
    ) if is_submission else (
        f"Compiled by Proof Explanation Studio (4036GENAIY Group 41 · immutable source hash <code>{_e(proof['proofHash'][:22])}…</code>). "
        f"Formal correctness of the underlying theorem rests on the pinned Mathlib4 source; this anonymized natural-language exposition ({_e(blinded_label)}) is prepared for blinded mathematical review and comprehension evaluation."
    ) if is_blinded else (
        f"Compiled by Proof Explanation Studio (4036GENAIY Group 41 · immutable source hash <code>{_e(proof['proofHash'][:22])}…</code>). "
        f"Formal correctness of the underlying theorem rests on the pinned Mathlib4 source; natural-language mathematical prose was generated by {_e(model_pretty)} and remains subject to expert mathematical review and blinded human evaluation."
    )}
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


def _pdf_inspect(pdf_path: Path) -> tuple[int, str]:
    import pymupdf

    with pymupdf.open(str(pdf_path)) as doc:
        text = "\n".join(page.get_text() for page in doc)
        return len(doc), text


def compile_run_to_pdf(
    proof: dict[str, Any],
    run: dict[str, Any],
    out_pdf: Path,
    out_html: Path | None = None,
    blinded_label: str | None = None,
) -> dict[str, Any]:
    """Compile an A4 academic PDF within the page limit for its source."""
    browser = _find_browser_binary()
    out_pdf.parent.mkdir(parents=True, exist_ok=True)
    page_limit = LIVE_PAPER_PAGE_LIMIT if proof["source"].get("kind") == "submission" else 2

    scales = [1.0, 0.95, 0.90, 0.85, 0.80, 0.75]
    chosen_scale = 1.0
    pages = 99
    extracted_text = ""

    with tempfile.TemporaryDirectory(dir=out_pdf.parent) as tmpdir:
        tmp_html = Path(tmpdir) / "paper.html"
        tmp_pdf = Path(tmpdir) / "paper.pdf"
        for scale in scales:
            chosen_scale = scale
            html_str = build_paper_html(
                proof,
                run,
                compact_scale=scale,
                embed_file_assets=True,
                blinded_label=blinded_label,
            )
            tmp_html.write_text(html_str, encoding="utf-8")
            cmd = [
                browser,
                "--headless=new",
                "--disable-gpu",
                "--no-sandbox",
                "--no-pdf-header-footer",
                "--allow-file-access-from-files",
                "--virtual-time-budget=2500",
                f"--print-to-pdf={tmp_pdf.resolve()}",
                tmp_html.resolve().as_uri(),
            ]
            proc = subprocess.run(cmd, capture_output=True, text=True, timeout=35)
            if proc.returncode != 0 or not tmp_pdf.exists():
                raise RuntimeError(f"Headless PDF compile failed ({proc.returncode}): {proc.stderr}")
            pages, extracted_text = _pdf_inspect(tmp_pdf)
            if 1 <= pages <= page_limit:
                break
        else:
            raise ValueError(f"{out_pdf} could not be typeset within {page_limit} pages")
        if blinded_label:
            leaks = [tok for tok in FORBIDDEN_BLINDED_TOKENS if tok in extracted_text.lower()]
            if leaks:
                raise ValueError(f"Blinded PDF {out_pdf} leaked model identifier(s): {leaks}")
        tmp_pdf.replace(out_pdf)

    if out_html is not None:
        out_html.parent.mkdir(parents=True, exist_ok=True)
        out_html.write_text(
            build_paper_html(
                proof,
                run,
                compact_scale=chosen_scale,
                embed_file_assets=False,
                blinded_label=blinded_label,
            ),
            encoding="utf-8",
        )

    paper_title = (run.get("academicPaper") or {}).get("title") or proof["title"]
    return {
        "runId": run["runId"],
        "proofId": proof["proofId"],
        "modelId": run["modelId"],
        "reasoningEffort": run["reasoningEffort"],
        "blindedLabel": blinded_label,
        "paperTitle": paper_title,
        "hasDedicatedManuscript": bool(run.get("academicPaper")),
        "pdfPath": str(out_pdf.relative_to(ROOT_DIR)).replace("\\", "/"),
        "htmlPath": str(out_html.relative_to(ROOT_DIR)).replace("\\", "/") if out_html else None,
        "pageCount": pages,
        "scaleUsed": chosen_scale,
        "withinTwoPageLimit": pages <= 2,
    }


def _write_demo_study_packets() -> None:
    """Generate print-ready student & teacher study packets matching the blinded PDFs."""
    from .schemas import load_reviewed_baselines

    packets_dir = DEMO_DIR / "study_packets"
    packets_dir.mkdir(parents=True, exist_ok=True)
    baselines = load_reviewed_baselines()
    proofs_meta = baselines.get("proofs", {})

    def _rubric_section(proof_id: str, heading: str, pdf_file: str) -> str:
        qs = (proofs_meta.get(proof_id) or {}).get("rubricQuestions", [])
        lines = [
            f"### {heading}",
            f"- **Assigned PDF:** `../blinded_pdfs/{pdf_file}`",
            "- **Reading time target:** ~4–5 minutes",
            "- **Comprehension questions (blind-scored 0–2 each; total 0–6):**",
        ]
        for idx, q in enumerate(qs, 1):
            lines.append(f"  {idx}. **[{q['dimension']}]** {q['prompt']}")
        lines.append("- **Separate perception ratings (not combined with comprehension score):**")
        lines.append("  - Self-reported confidence (1–5): `[ ] 1  [ ] 2  [ ] 3  [ ] 4  [ ] 5`")
        lines.append("  - Perceived clarity / readability (1–5): `[ ] 1  [ ] 2  [ ] 3  [ ] 4  [ ] 5`")
        lines.append("")
        return "\n".join(lines)

    # Student Group 1: T1 Paper A, T2 Paper A, T3 Paper A (unblinded: Terra -> Astra -> Terra)
    g1 = [
        "# Student Study Packet — Group 1 (Blinded Crossover)",
        "",
        "- **Course:** 4036GENAIY Generative AI Research Project (Leiden University · Group 41)",
        "- **Format:** 3 blinded 2-page mathematical papers (~20 minutes total, 1 per difficulty tier).",
        "- **Instructions:** Read each 2-page PDF in order, then answer the 3 brief comprehension questions from your own understanding without peeking ahead. Do not write your real name on this sheet; use your assigned pseudonymous ID (e.g., `S01`).",
        "",
        "- **Pseudonymous Participant ID:** `________`  |  **Consent given:** `[ ] Yes`",
        "- **Math background:** `[ ] Undergrad  [ ] Master's/PhD  [ ] Other`",
        "",
        "---",
        "",
        _rubric_section("tier1_compl_union", "Task 1 — Tier 1: De Morgan's Law (Set.compl_union)", "T1_DeMorgan_Paper_A.pdf"),
        _rubric_section("tier2_ivt_preconnected", "Task 2 — Tier 2: Preconnected IVT (intermediate_value_univ₂)", "T2_Preconnected_IVT_Paper_A.pdf"),
        _rubric_section("tier3_tychonoff_ultrafilter", "Task 3 — Tier 3: Tychonoff's Theorem (isCompact_pi_infinite)", "T3_Tychonoff_Paper_A.pdf"),
    ]
    (packets_dir / "student_group_1_packet.md").write_text("\n".join(g1), encoding="utf-8")

    # Student Group 2: T1 Paper B, T2 Paper B, T3 Paper B (unblinded: Astra -> Terra -> Astra)
    g2 = [
        "# Student Study Packet — Group 2 (Blinded Crossover)",
        "",
        "- **Course:** 4036GENAIY Generative AI Research Project (Leiden University · Group 41)",
        "- **Format:** 3 blinded 2-page mathematical papers (~20 minutes total, 1 per difficulty tier).",
        "- **Instructions:** Read each 2-page PDF in order, then answer the 3 brief comprehension questions from your own understanding without peeking ahead. Do not write your real name on this sheet; use your assigned pseudonymous ID (e.g., `S02`).",
        "",
        "- **Pseudonymous Participant ID:** `________`  |  **Consent given:** `[ ] Yes`",
        "- **Math background:** `[ ] Undergrad  [ ] Master's/PhD  [ ] Other`",
        "",
        "---",
        "",
        _rubric_section("tier1_compl_union", "Task 1 — Tier 1: De Morgan's Law (Set.compl_union)", "T1_DeMorgan_Paper_B.pdf"),
        _rubric_section("tier2_ivt_preconnected", "Task 2 — Tier 2: Preconnected IVT (intermediate_value_univ₂)", "T2_Preconnected_IVT_Paper_B.pdf"),
        _rubric_section("tier3_tychonoff_ultrafilter", "Task 3 — Tier 3: Tychonoff's Theorem (isCompact_pi_infinite)", "T3_Tychonoff_Paper_B.pdf"),
    ]
    (packets_dir / "student_group_2_packet.md").write_text("\n".join(g2), encoding="utf-8")

    # Teacher / Expert Paired Evaluation Packet (Odd: A -> B, Even: B -> A)
    teacher = [
        "# Teacher / Mathematician Paired Review Packet (Blinded A vs. B)",
        "",
        "- **Course:** 4036GENAIY Generative AI Research Project (Leiden University · Group 41)",
        "- **Format:** 3 blinded pairs (6 two-page PDFs total, ~25 minutes). Odd reviewers read **Paper A then Paper B**; even reviewers read **Paper B then Paper A**.",
        "- **Pseudonymous Reviewer ID:** `________`  |  **Order:** `[ ] Odd (A → B)  [ ] Even (B → A)`  |  **Consent given:** `[ ] Yes`",
        "",
        "---",
        "",
        "## Pair 1 — Tier 1: De Morgan's Law (`Set.compl_union`)",
        "- Files: `../blinded_pdfs/T1_DeMorgan_Paper_A.pdf` vs. `../blinded_pdfs/T1_DeMorgan_Paper_B.pdf`",
        "- Faithfulness to the mathematical argument [1–5]: Paper A: `___` | Paper B: `___`",
        "- Pedagogical clarity for a 1st-year student [1–5]: Paper A: `___` | Paper B: `___`",
        "- Would you hand this to students without edits? Paper A: `[ ] Yes  [ ] Minor edit  [ ] No` | Paper B: `[ ] Yes  [ ] Minor edit  [ ] No`",
        "- Preferred manuscript & 1-sentence reason: `Paper A / Paper B / Tie — ____________________________________`",
        "",
        "## Pair 2 — Tier 2: Preconnected IVT (`intermediate_value_univ₂`)",
        "- Files: `../blinded_pdfs/T2_Preconnected_IVT_Paper_A.pdf` vs. `../blinded_pdfs/T2_Preconnected_IVT_Paper_B.pdf`",
        "- Mathematical faithfulness to Mathlib's closed-cover proof (no bisection hallucination) [1–5]: Paper A: `___` | Paper B: `___`",
        "- Pedagogical clarity for an undergraduate topology student [1–5]: Paper A: `___` | Paper B: `___`",
        "- Would you hand this to students without edits? Paper A: `[ ] Yes  [ ] Minor edit  [ ] No` | Paper B: `[ ] Yes  [ ] Minor edit  [ ] No`",
        "- Preferred manuscript & 1-sentence reason: `Paper A / Paper B / Tie — ____________________________________`",
        "",
        "## Pair 3 — Tier 3: Tychonoff's Theorem (`isCompact_pi_infinite`)",
        "- Files: `../blinded_pdfs/T3_Tychonoff_Paper_A.pdf` vs. `../blinded_pdfs/T3_Tychonoff_Paper_B.pdf`",
        "- Mathematical faithfulness to ultrafilter pushforward & Axiom of Choice (`choose`) [1–5]: Paper A: `___` | Paper B: `___`",
        "- Clarity of Remark 1/2 (maximality, choice, box topology counterexample) [1–5]: Paper A: `___` | Paper B: `___`",
        "- Would you hand this to students without edits? Paper A: `[ ] Yes  [ ] Minor edit  [ ] No` | Paper B: `[ ] Yes  [ ] Minor edit  [ ] No`",
        "- Preferred manuscript & 1-sentence reason: `Paper A / Paper B / Tie — ____________________________________`",
        "",
    ]
    (packets_dir / "teacher_paired_packet.md").write_text("\n".join(teacher), encoding="utf-8")


def build_demo_pack(runs: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    """Build the complete demo/ folder: 6 blinded PDFs/HTMLs, 6 unblinded PDFs, blinding key & study packets."""
    if runs is None:
        runs = list_saved_runs()
    run_lookup: dict[tuple[str, str], dict[str, Any]] = {}
    for r in runs:
        if "parseError" in r:
            continue
        slug = f"{r['modelId']}-{r['reasoningEffort']}"
        run_lookup[(r["proofId"], slug)] = r

    blinded_pdf_dir = DEMO_DIR / "blinded_pdfs"
    blinded_html_dir = DEMO_DIR / "blinded_html"
    unblinded_pdf_dir = DEMO_DIR / "unblinded_pdfs"
    for d in (blinded_pdf_dir, blinded_html_dir, unblinded_pdf_dir):
        d.mkdir(parents=True, exist_ok=True)

    blinded_entries: list[dict[str, Any]] = []
    unblinded_entries: list[dict[str, Any]] = []

    for proof_id, slots in BLINDING_MAP.items():
        proof = load_proof(proof_id, verify_hash=True)
        prefix = DEMO_PROOF_PREFIX[proof_id]
        for slot_key, slug in slots.items():
            run = run_lookup[(proof_id, slug)]
            label = "Paper A" if slot_key == "paper-a" else "Paper B"
            slot_suffix = "Paper_A" if slot_key == "paper-a" else "Paper_B"

            out_pdf = blinded_pdf_dir / f"{prefix}_{slot_suffix}.pdf"
            out_html = blinded_html_dir / proof_id / f"{slot_key}.html"
            meta = compile_run_to_pdf(proof, run, out_pdf, out_html, blinded_label=label)
            meta["slotKey"] = slot_key
            meta["modelSlug"] = slug
            blinded_entries.append(meta)

            # Copy clean unblinded PDF into demo/unblinded_pdfs/ for instructor inspection
            src_unblinded = PAPERS_DIR / proof_id / f"{slug}.pdf"
            model_short = "Terra_medium" if "terra" in slug else "Astra_xhigh"
            dst_unblinded = unblinded_pdf_dir / f"{prefix}_{model_short}.pdf"
            if src_unblinded.exists():
                shutil.copy2(src_unblinded, dst_unblinded)
                unblinded_entries.append(
                    {
                        "proofId": proof_id,
                        "modelSlug": slug,
                        "pdfPath": str(dst_unblinded.relative_to(ROOT_DIR)).replace("\\", "/"),
                    }
                )

    key_payload = {
        "group": "Group 41",
        "members": ["Jarod de Graaf", "Ulaş Kiraç", "Kevin Kruijthof", "Can Nuri"],
        "course": "4036GENAIY — Generative AI (Leiden University)",
        "blindingDesign": {
            "studentGroup1": ["T1_DeMorgan_Paper_A.pdf", "T2_Preconnected_IVT_Paper_A.pdf", "T3_Tychonoff_Paper_A.pdf"],
            "studentGroup2": ["T1_DeMorgan_Paper_B.pdf", "T2_Preconnected_IVT_Paper_B.pdf", "T3_Tychonoff_Paper_B.pdf"],
            "studentGroup1Models": ["Terra (medium)", "Astra (xhigh)", "Terra (medium)"],
            "studentGroup2Models": ["Astra (xhigh)", "Terra (medium)", "Astra (xhigh)"],
            "teacherOddOrder": "Paper A -> Paper B on all 3 tiers",
            "teacherEvenOrder": "Paper B -> Paper A on all 3 tiers",
        },
        "papers": blinded_entries,
        "unblindedCopies": unblinded_entries,
    }
    (DEMO_DIR / "blinding_key.json").write_text(json.dumps(key_payload, indent=2) + "\n", encoding="utf-8")
    _write_demo_study_packets()
    return key_payload


def build_all_papers(include_demo: bool = True) -> list[dict[str, Any]]:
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
    if include_demo:
        build_demo_pack(runs)
    return results


def main() -> None:
    import sys

    papers_only = "--papers-only" in sys.argv
    results = build_all_papers(include_demo=not papers_only)
    print(f"Compiled {len(results)} formal academic mathematical paper PDF(s):")
    for r in results:
        status = "OK (<=2 pp)" if r["withinTwoPageLimit"] else "OVER LIMIT!"
        print(
            f"  {r['pdfPath']:58s} | {r['pageCount']} pp | scale={r['scaleUsed']} | "
            f"manuscript={r['hasDedicatedManuscript']} | {status}"
        )
    if not papers_only:
        key = json.loads((DEMO_DIR / "blinding_key.json").read_text(encoding="utf-8"))
        print(f"\nCompiled {len(key['papers'])} blinded evaluation PDF(s) in demo/blinded_pdfs/ (zero model leakage verified):")
        for b in key["papers"]:
            print(
                f"  {b['pdfPath']:58s} | {b['pageCount']} pp | scale={b['scaleUsed']} | {b['blindedLabel']}"
            )


if __name__ == "__main__":
    main()
