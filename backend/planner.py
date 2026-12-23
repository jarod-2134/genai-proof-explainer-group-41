"""Run loading, quantitative comparison, bounded schema repair, and live provider adapter."""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from .renderer_spec import CANVAS_HEIGHT, CANVAS_WIDTH, get_tool_catalog_payload
from .schemas import RUNS_DIR, SCHEMA_VERSION, TOOLSET_VERSION, list_proofs, load_proof
from .validator import validate_run_bundle


def load_run_file(path: Path) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def list_saved_runs() -> list[dict[str, Any]]:
    """Load and deterministically validate every saved run in runs/<proofId>/*.json."""
    proofs_by_id = {p["proofId"]: p for p in list_proofs(verify_hash=True)}
    results: list[dict[str, Any]] = []
    if not RUNS_DIR.exists():
        return results

    for proof_id, proof in sorted(proofs_by_id.items()):
        pdir = RUNS_DIR / proof_id
        if not pdir.exists():
            continue
        for run_path in sorted(pdir.glob("*.json")):
            if run_path.name.endswith(".paper.json"):
                continue
            try:
                raw = load_run_file(run_path)
            except Exception as exc:
                results.append({
                    "runId": run_path.stem,
                    "proofId": proof_id,
                    "file": str(run_path.relative_to(RUNS_DIR.parent)),
                    "parseError": str(exc),
                })
                continue

            init_bundle = raw.get("initialDraft") or {}
            rev_bundle = raw.get("revisedDraft") or {}
            rep_bundle = raw.get("repairedDraft")

            init_val = validate_run_bundle(
                proof,
                init_bundle.get("proposal", {}),
                init_bundle.get("renderPlan", {}),
                init_bundle.get("toolRequests", []),
            )
            rev_val = validate_run_bundle(
                proof,
                rev_bundle.get("proposal", {}),
                rev_bundle.get("renderPlan", {}),
                rev_bundle.get("toolRequests", []),
            )
            rep_val = (
                validate_run_bundle(
                    proof,
                    rep_bundle.get("proposal", {}),
                    rep_bundle.get("renderPlan", {}),
                    rep_bundle.get("toolRequests", []),
                )
                if isinstance(rep_bundle, dict)
                else None
            )

            enriched = dict(raw)
            enriched["file"] = str(run_path.relative_to(RUNS_DIR.parent)).replace("\\", "/")
            paper_path = run_path.with_suffix(".paper.json")
            if paper_path.exists():
                try:
                    enriched["academicPaper"] = load_run_file(paper_path)
                    enriched["academicPaperFile"] = str(paper_path.relative_to(RUNS_DIR.parent)).replace("\\", "/")
                except Exception as exc:
                    enriched["academicPaperError"] = str(exc)
            enriched["validation"] = {
                "initial": init_val,
                "revised": rev_val,
                "repaired": rep_val,
            }
            results.append(enriched)
    return results


def build_experiment_summary(runs: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    """Aggregate exact quantitative metrics across all validated runs."""
    runs = runs if runs is not None else list_saved_runs()
    proofs = {p["proofId"]: p for p in list_proofs(verify_hash=True)}

    rows: list[dict[str, Any]] = []
    by_model: dict[str, list[dict[str, Any]]] = {}

    for r in runs:
        if "parseError" in r:
            rows.append({
                "runId": r["runId"],
                "proofId": r["proofId"],
                "parseError": r["parseError"],
            })
            continue
        pid = r["proofId"]
        proof = proofs[pid]
        iv = r["validation"]["initial"]
        rv = r["validation"]["revised"]
        repv = r["validation"].get("repaired")
        im = iv["metrics"]
        rm = rv["metrics"]
        repm = repv["metrics"] if repv else None
        rev_prop = r["revisedDraft"]["proposal"]
        init_prop = r["initialDraft"]["proposal"]
        row = {
            "runId": r["runId"],
            "proofId": pid,
            "tier": proof["tier"],
            "proofTitle": proof["title"],
            "leanLineCount": proof.get("leanLineCount", len(proof["leanCode"].splitlines())),
            "modelId": r["modelId"],
            "reasoningEffort": r["reasoningEffort"],
            "modelLabel": f"{r['modelId']} ({r['reasoningEffort']})",
            "initialWorld": init_prop.get("world", ""),
            "revisedWorld": rev_prop.get("world", ""),
            "worldChangedInRevision": init_prop.get("world", "") != rev_prop.get("world", ""),
            "initialAccepted": iv["acceptedForRender"],
            "revisedAccepted": rv["acceptedForRender"],
            "schemaRepairApplied": bool(r.get("schemaRepairApplied")),
            "repairedAccepted": repv["acceptedForRender"] if repv else None,
            "repairedErrors": repm["errorCount"] if repm else None,
            "initialErrors": im["errorCount"],
            "revisedErrors": rm["errorCount"],
            "initialWarnings": im["warningCount"],
            "revisedWarnings": rm["warningCount"],
            "initialExprCoverage": im["expressionCoverage"],
            "revisedExprCoverage": rm["expressionCoverage"],
            "initialEventCoverage": im["eventCoverage"],
            "revisedEventCoverage": rm["eventCoverage"],
            "initialOperationCount": im["operationCount"],
            "revisedOperationCount": rm["operationCount"],
            "initialCorrespondenceCount": im["correspondenceCount"],
            "revisedCorrespondenceCount": rm["correspondenceCount"],
            "initialClaimCount": im["claimCount"],
            "revisedClaimCount": rm["claimCount"],
            "revisedQuantifierRate": rm["quantifierPreservationRate"],
            "revisedStepCount": rm["stepCount"],
            "revisedProbeCount": rm["probeCount"],
            "revisedLimitCount": rm["limitCount"],
            "revisedAlternativeCount": rm["alternativeCount"],
            "revisedToolRequestCount": rm["toolRequestCount"],
            "provenanceBreakdown": rm["provenanceBreakdown"],
            "opaqueCompressionAddressed": rv["checks"].get("opaqueCompressionAddressed", False),
            "scopeDisciplineValid": rv["checks"].get("scopeDisciplineValid", False),
            "revisionSummary": rev_prop.get("selfAssessment", {}).get("revisionChanges", ""),
        }
        rows.append(row)
        by_model.setdefault(row["modelLabel"], []).append(row)

    model_aggregates: dict[str, Any] = {}
    for label, mrows in by_model.items():
        n = len(mrows)
        model_aggregates[label] = {
            "runCount": n,
            "initialPassCount": sum(1 for x in mrows if x["initialAccepted"]),
            "revisedPassCount": sum(1 for x in mrows if x["revisedAccepted"]),
            "postRepairPassCount": sum(
                1 for x in mrows if x["revisedAccepted"] or (x["repairedAccepted"] is True)
            ),
            "schemaRepairsUsed": sum(1 for x in mrows if x["schemaRepairApplied"]),
            "avgInitialErrors": round(sum(x["initialErrors"] for x in mrows) / n, 2),
            "avgRevisedErrors": round(sum(x["revisedErrors"] for x in mrows) / n, 2),
            "avgRevisedWarnings": round(sum(x["revisedWarnings"] for x in mrows) / n, 2),
            "avgExprCoverage": round(sum(x["revisedExprCoverage"] for x in mrows) / n, 3),
            "avgEventCoverage": round(sum(x["revisedEventCoverage"] for x in mrows) / n, 3),
            "avgInitialOps": round(sum(x["initialOperationCount"] for x in mrows) / n, 2),
            "avgRevisedOps": round(sum(x["revisedOperationCount"] for x in mrows) / n, 2),
            "avgCorrespondenceCount": round(sum(x["revisedCorrespondenceCount"] for x in mrows) / n, 2),
            "avgClaimCount": round(sum(x["revisedClaimCount"] for x in mrows) / n, 2),
            "avgStepCount": round(sum(x["revisedStepCount"] for x in mrows) / n, 2),
            "avgProbeCount": round(sum(x["revisedProbeCount"] for x in mrows) / n, 2),
            "avgLimitCount": round(sum(x["revisedLimitCount"] for x in mrows) / n, 2),
            "totalToolRequests": sum(x["revisedToolRequestCount"] for x in mrows),
            "opaqueCompressionPassCount": sum(1 for x in mrows if x["opaqueCompressionAddressed"]),
        }

    return {
        "schemaVersion": SCHEMA_VERSION,
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "totalRuns": len(rows),
        "rows": rows,
        "byModel": model_aggregates,
    }


def _build_live_prompt(proof: dict[str, Any], custom_brief: str) -> str:
    catalog = get_tool_catalog_payload()
    return (
        "You are Proof Explanation Studio's planning module.\n"
        "Return ONLY valid JSON with keys: proposal, renderPlan, toolRequests.\n"
        f"- schemaVersion must be '{SCHEMA_VERSION}', toolsetVersion must be '{TOOLSET_VERSION}'.\n"
        f"- proofId must be '{proof['proofId']}', proofHash must be '{proof['proofHash']}'.\n"
        f"- canvas must be {{'width': {CANVAS_WIDTH}, 'height': {CANVAS_HEIGHT}}}.\n"
        f"- Allowed tools: {list(catalog['tools'].keys())}.\n"
        f"- Custom learner brief: {custom_brief}\n"
        f"- ProofRecord JSON:\n{json.dumps(proof, ensure_ascii=False)}\n"
    )


def request_json_completion(
    messages: list[dict[str, str]], model_id: str, *, reasoning_effort: str | None = None,
) -> dict[str, Any]:
    api_key = os.environ.get("OPENAI_API_KEY", "").strip()
    api_base = os.environ.get("OPENAI_API_BASE", "https://api.openai.com/v1").rstrip("/")
    body = {"model": model_id, "messages": messages, "response_format": {"type": "json_object"}}
    if reasoning_effort:
        body["reasoning_effort"] = reasoning_effort
    request = urllib.request.Request(
        f"{api_base}/chat/completions",
        data=json.dumps(body).encode("utf-8"),
        headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=90) as response:
        content = json.load(response)["choices"][0]["message"]["content"]
    return json.loads(content)


def generate_or_replay(
    proof_id: str,
    learner_brief: str,
    model_id: str = "gpt-6.2-astra",
    reasoning_effort: str = "xhigh",
    mode: str = "auto",
) -> dict[str, Any]:
    """
    Attempt live generation via OpenAI-compatible API if configured (and mode != 'replay'),
    with bounded 1-repair validation. Falls back cleanly with explicit disclosure to cached replay.
    """
    proof = load_proof(proof_id, verify_hash=True)
    api_key = os.environ.get("OPENAI_API_KEY", "").strip()
    if mode != "replay" and api_key:
        started = time.time()
        prompt = _build_live_prompt(proof, learner_brief)
        attempts = 0
        last_errors: list[dict[str, str]] = []
        raw_content = ""
        while attempts < 2:
            attempts += 1
            messages = [
                {"role": "system", "content": "Output strict JSON only. Preserve mathematical fidelity and Lean IDs."},
                {"role": "user", "content": prompt},
            ]
            if last_errors:
                messages.append({"role": "assistant", "content": raw_content})
                messages.append({
                    "role": "user",
                    "content": f"Schema/grounding repair (final attempt). Fix these validation errors:\n{json.dumps(last_errors)}",
                })
            try:
                parsed = request_json_completion(messages, model_id)
                raw_content = json.dumps(parsed)
                report = validate_run_bundle(
                    proof,
                    parsed.get("proposal", {}),
                    parsed.get("renderPlan", {}),
                    parsed.get("toolRequests", []),
                )
                if report["acceptedForRender"]:
                    return {
                        "modeUsed": "live_api",
                        "fallbackDisclosed": False,
                        "attempts": attempts,
                        "elapsedSeconds": round(time.time() - started, 2),
                        "bundle": parsed,
                        "validation": report,
                    }
                last_errors = report["errors"]
            except (urllib.error.URLError, TimeoutError, KeyError, json.JSONDecodeError) as exc:
                last_errors = [{"code": "LIVE_PROVIDER_ERROR", "message": str(exc)}]
                break

        # Disclosed fallback after bounded retry failure
        fallback_note = f"Live API call failed validation/transport after {attempts} attempt(s); serving verified cached replay with disclosure."
    else:
        fallback_note = (
            "Replay mode selected (or no OPENAI_API_KEY configured in environment). "
            "Serving exact pre-recorded real model run with full provenance disclosure."
        )

    slug = f"{model_id}-{reasoning_effort}.json"
    candidate_path = RUNS_DIR / proof_id / slug
    if not candidate_path.exists():
        # Pick any available run for that proof
        matches = sorted((RUNS_DIR / proof_id).glob("*.json"))
        if not matches:
            return {
                "modeUsed": "unavailable",
                "fallbackDisclosed": True,
                "notice": "No live provider configured and no cached run found for this proof yet.",
            }
        candidate_path = matches[0]

    saved = load_run_file(candidate_path)
    rev = saved["revisedDraft"]
    report = validate_run_bundle(proof, rev["proposal"], rev["renderPlan"], rev.get("toolRequests", []))
    return {
        "modeUsed": "cached_replay",
        "fallbackDisclosed": True,
        "notice": fallback_note,
        "sourceRunFile": str(candidate_path.relative_to(RUNS_DIR.parent)).replace("\\", "/"),
        "requestedBrief": learner_brief,
        "bundle": rev,
        "validation": report,
    }


def codex_cli_available() -> bool:
    return shutil.which("codex") is not None
