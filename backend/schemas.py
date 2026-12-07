"""Shared contract constants, canonical hashing, and immutable corpus loaders."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path
from typing import Any

SCHEMA_VERSION = "1.0.0"
TOOLSET_VERSION = "1.0.0"

ROOT_DIR = Path(__file__).resolve().parent.parent
CORPUS_DIR = ROOT_DIR / "corpus"
RUNS_DIR = ROOT_DIR / "runs"
SCHEMAS_DIR = ROOT_DIR / "schemas"
STUDY_RESPONSES_DIR = RUNS_DIR / "study_responses"

VALID_CORRESPONDENCE_KINDS = {
    "object",
    "assumption",
    "transformation",
    "branch",
    "construction",
    "composition",
}

VALID_PROVENANCE = {
    "source_derived",
    "illustrative_instance",
    "alternative_argument",
    "intuition_analogy",
}

VALID_BADGE_TONES = {
    "axiom",
    "assumption",
    "derived",
    "contradiction",
    "instance",
    "warning",
}


def compute_proof_hash(proof: dict[str, Any]) -> str:
    """Compute a deterministic SHA-256 hash over a ProofRecord excluding proofHash."""
    payload = {k: v for k, v in proof.items() if k != "proofHash"}
    canonical = json.dumps(payload, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return "sha256:" + hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def load_manifest() -> dict[str, Any]:
    path = CORPUS_DIR / "manifest.json"
    with path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def load_proof(proof_id: str, verify_hash: bool = True) -> dict[str, Any]:
    """Load an immutable ProofRecord from corpus/ and verify schemaVersion & hash."""
    manifest = load_manifest()
    entries = {item["proofId"]: item for item in manifest.get("proofs", [])}
    if proof_id not in entries:
        raise KeyError(f"Unknown proofId: {proof_id}")
    path = CORPUS_DIR / entries[proof_id]["file"]
    with path.open("r", encoding="utf-8") as fh:
        record = json.load(fh)
    if record.get("schemaVersion") != SCHEMA_VERSION:
        raise ValueError(
            f"Unsupported ProofRecord schemaVersion: {record.get('schemaVersion')} (expected {SCHEMA_VERSION})"
        )
    if verify_hash:
        expected = compute_proof_hash(record)
        if record.get("proofHash") != expected:
            raise ValueError(
                f"ProofRecord hash mismatch for {proof_id}: stored={record.get('proofHash')} computed={expected}"
            )
    return record


def list_proofs(verify_hash: bool = True) -> list[dict[str, Any]]:
    manifest = load_manifest()
    return [load_proof(item["proofId"], verify_hash=verify_hash) for item in manifest.get("proofs", [])]


def load_reviewed_baselines() -> dict[str, Any]:
    with (CORPUS_DIR / "reviewed_baselines.json").open("r", encoding="utf-8") as fh:
        return json.load(fh)


def load_qwen_baseline() -> dict[str, Any]:
    with (CORPUS_DIR / "qwen_failed_baseline.json").open("r", encoding="utf-8") as fh:
        return json.load(fh)
