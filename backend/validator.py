"""Deterministic structural, provenance, reference, scope, and RenderPlan validator."""
from __future__ import annotations

from typing import Any
from .schemas import (
    SCHEMA_VERSION,
    TOOLSET_VERSION,
    VALID_BADGE_TONES,
    VALID_CORRESPONDENCE_KINDS,
    VALID_PROVENANCE,
)
from .renderer_spec import CANVAS_HEIGHT, CANVAS_WIDTH, TOOL_REGISTRY


def _is_number(val: Any) -> bool:
    return isinstance(val, (int, float)) and not isinstance(val, bool)


def _valid_ref_ids(proof: dict[str, Any]) -> set[str]:
    ids: set[str] = set()
    for expr in proof.get("expressions", []):
        ids.add(expr["id"])
    for ev in proof.get("events", []):
        ids.add(ev["id"])
    for sc in proof.get("scopes", []):
        ids.add(sc["id"])
        for hyp in sc.get("hypotheses", []):
            ids.add(hyp["id"])
    return ids


def _scope_ancestors(proof: dict[str, Any]) -> dict[str, set[str]]:
    parent_map = {sc["id"]: sc.get("parentScopeId") for sc in proof.get("scopes", [])}
    ancestors: dict[str, set[str]] = {}
    for sid in parent_map:
        seen = {sid}
        cur = parent_map[sid]
        while cur is not None and cur not in seen:
            seen.add(cur)
            cur = parent_map.get(cur)
        ancestors[sid] = seen
    return ancestors


def _hyp_scope_map(proof: dict[str, Any]) -> dict[str, str]:
    out: dict[str, str] = {}
    for sc in proof.get("scopes", []):
        for hyp in sc.get("hypotheses", []):
            out[hyp["id"]] = sc["id"]
    return out


def validate_run_bundle(
    proof: dict[str, Any],
    proposal: dict[str, Any],
    plan: dict[str, Any],
    tool_requests: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """Validate a RepresentationProposal + RenderPlan + ToolRequest[] against an immutable ProofRecord."""
    tool_requests = tool_requests or []
    errors: list[dict[str, str]] = []
    warnings: list[dict[str, str]] = []
    checks: dict[str, bool] = {}

    valid_ids = _valid_ref_ids(proof)
    expr_ids = {e["id"] for e in proof.get("expressions", [])}
    event_ids = {e["id"] for e in proof.get("events", [])}
    scope_ids = {s["id"] for s in proof.get("scopes", [])}
    ancestors = _scope_ancestors(proof)
    hyp_scope = _hyp_scope_map(proof)

    # 1. Schema version & proof hash binding
    schema_ok = (
        proposal.get("schemaVersion") == SCHEMA_VERSION
        and plan.get("schemaVersion") == SCHEMA_VERSION
        and plan.get("toolsetVersion") == TOOLSET_VERSION
    )
    if not schema_ok:
        errors.append({
            "code": "SCHEMA_VERSION_MISMATCH",
            "message": f"Expected schemaVersion={SCHEMA_VERSION} and toolsetVersion={TOOLSET_VERSION}.",
        })
    checks["schemaVersionMatch"] = schema_ok

    hash_ok = (
        proposal.get("proofId") == proof["proofId"]
        and plan.get("proofId") == proof["proofId"]
        and proposal.get("proofHash") == proof["proofHash"]
        and plan.get("proofHash") == proof["proofHash"]
    )
    if not hash_ok:
        errors.append({
            "code": "PROOF_HASH_MISMATCH",
            "message": "Proposal or RenderPlan proofId/proofHash does not match the immutable ProofRecord.",
        })
    checks["proofHashMatch"] = hash_ok

    # 2. Proposal required fields
    req_prop_fields = [
        "proposalId", "modelId", "reasoningEffort", "world", "medium",
        "narrativeSummary", "coreInsight", "correspondence", "claims", "limits", "alternatives",
    ]
    missing_prop = [f for f in req_prop_fields if not proposal.get(f)]
    if missing_prop:
        errors.append({
            "code": "MISSING_PROPOSAL_FIELDS",
            "message": f"RepresentationProposal missing required fields: {', '.join(missing_prop)}.",
        })
    checks["proposalFieldsComplete"] = len(missing_prop) == 0

    # 3. Correspondence IDs, kinds, provenance, and scope discipline
    corr_list = proposal.get("correspondence", [])
    corr_refs_ok = True
    corr_scope_ok = True
    covered_expr_ids: set[str] = set()
    covered_event_ids: set[str] = set()
    provenance_counts: dict[str, int] = {}

    if not isinstance(corr_list, list) or len(corr_list) == 0:
        corr_refs_ok = False
        errors.append({"code": "EMPTY_CORRESPONDENCE", "message": "Proposal must include correspondence mappings."})
    else:
        for idx, item in enumerate(corr_list):
            ref = item.get("formalRefId")
            sc = item.get("scopeId")
            kind = item.get("kind")
            prov = item.get("provenance")
            if prov in VALID_PROVENANCE:
                provenance_counts[prov] = provenance_counts.get(prov, 0) + 1
            else:
                corr_refs_ok = False
                errors.append({
                    "code": "INVALID_PROVENANCE",
                    "message": f"Correspondence[{idx}] has invalid provenance '{prov}'.",
                })
            if kind not in VALID_CORRESPONDENCE_KINDS:
                corr_refs_ok = False
                errors.append({
                    "code": "INVALID_CORRESPONDENCE_KIND",
                    "message": f"Correspondence[{idx}] has invalid kind '{kind}'.",
                })
            if ref not in valid_ids:
                corr_refs_ok = False
                errors.append({
                    "code": "UNKNOWN_FORMAL_REF",
                    "message": f"Correspondence[{idx}] references unknown formalRefId '{ref}'.",
                })
            else:
                if ref in expr_ids:
                    covered_expr_ids.add(ref)
                if ref in event_ids:
                    covered_event_ids.add(ref)
            if sc not in scope_ids:
                corr_scope_ok = False
                errors.append({
                    "code": "UNKNOWN_SCOPE",
                    "message": f"Correspondence[{idx}] references unknown scopeId '{sc}'.",
                })
            elif ref in hyp_scope and hyp_scope[ref] not in ancestors.get(sc, set()):
                corr_scope_ok = False
                errors.append({
                    "code": "SCOPE_VIOLATION",
                    "message": f"Correspondence[{idx}] uses hypothesis '{ref}' (defined in {hyp_scope[ref]}) outside its valid scope '{sc}'.",
                })
    checks["correspondenceRefsValid"] = corr_refs_ok
    checks["scopeDisciplineValid"] = corr_scope_ok

    # 4. Claims check (formalRefIds, provenance, quantifier preservation)
    claims_list = proposal.get("claims", [])
    claims_ok = True
    quantifier_preserved_count = 0
    if not isinstance(claims_list, list) or len(claims_list) == 0:
        claims_ok = False
        errors.append({"code": "EMPTY_CLAIMS", "message": "Proposal must state explicit claims with formalRefIds."})
    else:
        for idx, cl in enumerate(claims_list):
            refs = cl.get("formalRefIds", [])
            sc = cl.get("scopeId")
            prov = cl.get("provenance")
            if prov not in VALID_PROVENANCE:
                claims_ok = False
                errors.append({"code": "INVALID_CLAIM_PROVENANCE", "message": f"Claim[{idx}] invalid provenance '{prov}'."})
            if sc not in scope_ids:
                claims_ok = False
                errors.append({"code": "UNKNOWN_CLAIM_SCOPE", "message": f"Claim[{idx}] unknown scopeId '{sc}'."})
            if not refs:
                claims_ok = False
                errors.append({"code": "UNGROUNDED_CLAIM", "message": f"Claim[{idx}] has no formalRefIds."})
            for r in refs:
                if r not in valid_ids:
                    claims_ok = False
                    errors.append({"code": "UNKNOWN_CLAIM_REF", "message": f"Claim[{idx}] references unknown ID '{r}'."})
                else:
                    if r in expr_ids:
                        covered_expr_ids.add(r)
                    if r in event_ids:
                        covered_event_ids.add(r)
                    if r in hyp_scope and sc in ancestors and hyp_scope[r] not in ancestors[sc]:
                        claims_ok = False
                        errors.append({
                            "code": "CLAIM_SCOPE_VIOLATION",
                            "message": f"Claim[{idx}] uses hypothesis '{r}' outside scope '{sc}'.",
                        })
            if cl.get("preservesQuantifiers") is True:
                quantifier_preserved_count += 1
            elif prov == "source_derived":
                warnings.append({
                    "code": "SOURCE_CLAIM_QUANTIFIER_WEAKENED",
                    "message": f"Claim[{idx}] marked source_derived but preservesQuantifiers=false.",
                })
    checks["claimsGroundedValid"] = claims_ok

    # 5. RenderPlan operations, canvas bounds, and references
    canvas = plan.get("canvas", {})
    canvas_ok = canvas.get("width") == CANVAS_WIDTH and canvas.get("height") == CANVAS_HEIGHT
    if not canvas_ok:
        errors.append({
            "code": "INVALID_CANVAS_SIZE",
            "message": f"RenderPlan canvas must be {CANVAS_WIDTH}x{CANVAS_HEIGHT}.",
        })
    checks["canvasBoundsSpec"] = canvas_ok

    ops = plan.get("operations", [])
    ops_ok = True
    op_ids: set[str] = set()
    invalid_op_count = 0
    if not isinstance(ops, list) or len(ops) == 0:
        ops_ok = False
        errors.append({"code": "EMPTY_RENDER_PLAN", "message": "RenderPlan must contain at least one tool operation."})
    else:
        for idx, op in enumerate(ops):
            oid = op.get("id")
            tool = op.get("tool")
            pref = op.get("proofRef")
            if not oid or oid in op_ids:
                ops_ok = False
                invalid_op_count += 1
                errors.append({"code": "DUPLICATE_OR_MISSING_OP_ID", "message": f"Operation[{idx}] has missing or duplicate id '{oid}'."})
            else:
                op_ids.add(oid)
            if pref not in valid_ids:
                ops_ok = False
                invalid_op_count += 1
                errors.append({"code": "UNKNOWN_OP_PROOF_REF", "message": f"Operation '{oid}' references unknown proofRef '{pref}'."})
            else:
                if pref in expr_ids:
                    covered_expr_ids.add(pref)
                if pref in event_ids:
                    covered_event_ids.add(pref)
            if tool not in TOOL_REGISTRY:
                ops_ok = False
                invalid_op_count += 1
                errors.append({"code": "UNSUPPORTED_TOOL", "message": f"Operation '{oid}' uses unsupported tool '{tool}' (log a ToolRequest instead)."})
                continue
            spec = TOOL_REGISTRY[tool]
            for req_k in spec["required"]:
                if req_k not in op:
                    ops_ok = False
                    invalid_op_count += 1
                    errors.append({"code": "MISSING_TOOL_PARAM", "message": f"Operation '{oid}' ({tool}) missing required param '{req_k}'."})
            if tool == "region" and op.get("shape") not in spec["allowedShapes"]:
                ops_ok = False
                invalid_op_count += 1
                errors.append({"code": "INVALID_REGION_SHAPE", "message": f"Operation '{oid}' invalid shape '{op.get('shape')}'."})
            if tool == "badge" and op.get("tone") not in VALID_BADGE_TONES:
                ops_ok = False
                invalid_op_count += 1
                errors.append({"code": "INVALID_BADGE_TONE", "message": f"Operation '{oid}' invalid badge tone '{op.get('tone')}'."})
            if tool == "curve":
                pts = op.get("points", [])
                if not isinstance(pts, list) or len(pts) < 2:
                    ops_ok = False
                    invalid_op_count += 1
                    errors.append({"code": "INVALID_CURVE_POINTS", "message": f"Curve '{oid}' requires at least 2 [x,y] points."})
                else:
                    for pt in pts:
                        if not (isinstance(pt, list) and len(pt) == 2 and _is_number(pt[0]) and _is_number(pt[1])):
                            ops_ok = False
                            invalid_op_count += 1
                            errors.append({"code": "MALFORMED_CURVE_POINT", "message": f"Curve '{oid}' has malformed point {pt}."})
                            break
                        if not (0 <= pt[0] <= CANVAS_WIDTH and 0 <= pt[1] <= CANVAS_HEIGHT):
                            warnings.append({"code": "CURVE_OUT_OF_BOUNDS", "message": f"Curve '{oid}' has point {pt} outside canvas."})
            for k, (lo, hi) in spec.get("numericBounds", {}).items():
                if k in op:
                    if not _is_number(op[k]):
                        ops_ok = False
                        invalid_op_count += 1
                        errors.append({"code": "NON_NUMERIC_PARAM", "message": f"Operation '{oid}' param '{k}' must be numeric."})
                    elif not (lo <= op[k] <= hi):
                        warnings.append({"code": "PARAM_OUT_OF_BOUNDS", "message": f"Operation '{oid}' param '{k}'={op[k]} outside [{lo}, {hi}]."})
    checks["renderOperationsValid"] = ops_ok

    # 6. Steps & Probes check
    steps = plan.get("steps", [])
    steps_ok = True
    if not isinstance(steps, list) or len(steps) == 0:
        steps_ok = False
        errors.append({"code": "EMPTY_STEPS", "message": "RenderPlan must define at least one interactive step."})
    else:
        for idx, st in enumerate(steps):
            ev_ref = st.get("eventRef")
            if ev_ref not in event_ids:
                steps_ok = False
                errors.append({"code": "UNKNOWN_STEP_EVENT", "message": f"Step[{idx}] references unknown eventRef '{ev_ref}'."})
            else:
                covered_event_ids.add(ev_ref)
            for oid in st.get("highlightIds", []) + st.get("visibleIds", []):
                if oid not in op_ids:
                    steps_ok = False
                    errors.append({"code": "UNKNOWN_STEP_OP_ID", "message": f"Step[{idx}] references unknown operation ID '{oid}'."})
    checks["stepsValid"] = steps_ok

    probes = plan.get("probes", [])
    probes_ok = True
    for idx, pr in enumerate(probes):
        if pr.get("kind") not in ("toggle", "choice"):
            probes_ok = False
            errors.append({"code": "INVALID_PROBE_KIND", "message": f"Probe[{idx}] kind must be 'toggle' or 'choice'."})
        opts = pr.get("options", [])
        if not isinstance(opts, list) or len(opts) < 2:
            probes_ok = False
            errors.append({"code": "PROBE_TOO_FEW_OPTIONS", "message": f"Probe[{idx}] needs at least 2 options."})
        for oidx, opt in enumerate(opts):
            if opt.get("proofRef") not in valid_ids:
                probes_ok = False
                errors.append({"code": "UNKNOWN_PROBE_PROOF_REF", "message": f"Probe[{idx}].options[{oidx}] unknown proofRef '{opt.get('proofRef')}'."})
            for oid in opt.get("highlightIds", []) + opt.get("showIds", []) + opt.get("hideIds", []):
                if oid not in op_ids:
                    probes_ok = False
                    errors.append({"code": "UNKNOWN_PROBE_OP_ID", "message": f"Probe[{idx}].options[{oidx}] unknown op ID '{oid}'."})
    checks["probesValid"] = probes_ok

    # 7. Check ToolRequests structure
    tr_ok = True
    for idx, tr in enumerate(tool_requests):
        for req_k in ["requestId", "capabilityName", "intendedOperation", "whyNeeded", "requiredMathChecks", "fallbackUsed"]:
            if not tr.get(req_k):
                tr_ok = False
                warnings.append({"code": "INCOMPLETE_TOOL_REQUEST", "message": f"ToolRequest[{idx}] missing '{req_k}'."})
    checks["toolRequestsWellFormed"] = tr_ok

    # 8. Opaque compression disclosure check
    opaque_events = [ev["id"] for ev in proof.get("events", []) if ev.get("opaqueCompression")]
    opaque_covered = all(eid in covered_event_ids for eid in opaque_events)
    if opaque_events and not opaque_covered:
        warnings.append({
            "code": "OPAQUE_EVENT_UNEXPLAINED",
            "message": f"Opaque compressed proof events not mapped in steps/correspondence: {', '.join(opaque_events)}.",
        })
    checks["opaqueCompressionAddressed"] = opaque_covered

    # 9. Limits and alternatives disclosure
    if len(proposal.get("limits", [])) == 0:
        warnings.append({"code": "NO_LIMITS_STATED", "message": "Analogy limits list is empty."})
    if len(proposal.get("alternatives", [])) == 0:
        warnings.append({"code": "NO_ALTERNATIVES_STATED", "message": "No alternative explanatory worlds proposed."})

    # Compute deterministic metrics
    expr_coverage = round(len(covered_expr_ids) / max(1, len(expr_ids)), 3)
    event_coverage = round(len(covered_event_ids) / max(1, len(event_ids)), 3)
    quantifier_rate = round(quantifier_preserved_count / max(1, len(claims_list)), 3)
    accepted = len(errors) == 0

    outstanding_review = [
        "Expert mathematical review of natural-language prose and analogy fidelity (structural checks cannot certify prose).",
        "Human learner comprehension & transfer evaluation (0-6 blind rubric).",
    ]
    if provenance_counts.get("alternative_argument", 0) > 0:
        outstanding_review.append("Independent mathematical check of any claim labelled 'alternative_argument'.")

    return {
        "schemaVersion": SCHEMA_VERSION,
        "proofId": proof["proofId"],
        "proposalId": proposal.get("proposalId", "unknown"),
        "acceptedForRender": accepted,
        "status": "accepted_pending_expert_review" if accepted else "rejected_structural_or_scope_error",
        "checks": checks,
        "metrics": {
            "errorCount": len(errors),
            "warningCount": len(warnings),
            "expressionCoverage": expr_coverage,
            "eventCoverage": event_coverage,
            "correspondenceCount": len(corr_list) if isinstance(corr_list, list) else 0,
            "claimCount": len(claims_list) if isinstance(claims_list, list) else 0,
            "quantifierPreservationRate": quantifier_rate,
            "operationCount": len(ops) if isinstance(ops, list) else 0,
            "stepCount": len(steps) if isinstance(steps, list) else 0,
            "probeCount": len(probes) if isinstance(probes, list) else 0,
            "limitCount": len(proposal.get("limits", [])),
            "alternativeCount": len(proposal.get("alternatives", [])),
            "toolRequestCount": len(tool_requests),
            "provenanceBreakdown": provenance_counts,
            "invalidOperationCount": invalid_op_count,
        },
        "errors": errors,
        "warnings": warnings,
        "outstandingReview": outstanding_review,
    }
