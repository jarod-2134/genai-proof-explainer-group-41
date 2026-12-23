"""Unit and live HTTP integration tests for Proof Explanation Studio."""
from __future__ import annotations

import json
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path

from backend import study
from backend.planner import build_experiment_summary, list_saved_runs
from backend.schemas import STUDY_RESPONSES_DIR, list_proofs, load_proof
from backend.server import create_server
from backend.validator import validate_run_bundle


class ProofExplanationStudioTests(unittest.TestCase):
    def test_manual_papers_are_independent_of_assignment_and_role(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            directory = Path(tmp)
            study.initialize(directory)
            for track in study.FILES:
                trials = [
                    {"proofId": pid, "answer": answer, "reviews": [
                        {"slot": slot, "enjoyment": 4, "clarity": 3, "feedback": ""}]}
                    for pid, answer, slot in zip(study.ANSWERS, "CBD", ["paper-a", "paper-b", "paper-b"])
                ]
                record = {"studyTrack": track, "counterbalanceArm": "Manual", "trials": trials}
                path = study.save(directory, record)
                self.assertEqual(path.name, study.FILES[track])
                saved = json.loads(path.read_text(encoding="utf-8"))[0]["trials"]
                self.assertTrue(all(t["correct"] for t in saved))
                self.assertEqual([t["questionSlot"] for t in saved], ["paper-a", "paper-b", "paper-b"])
                self.assertEqual([t["reviews"][0]["model"] for t in saved],
                                 ["gpt-6.1-terra-medium", "gpt-6.1-terra-medium", "gpt-6.2-astra-xhigh"])
                trials[0]["reviews"][0]["slot"] = "paper-c"
                with self.assertRaises(ValueError):
                    study.save(directory, record)
            self.assertEqual(study.counts(directory), {"student_pdf": 0, "teacher_pdf": 0, "total": 2})

    def test_corpus_hashes_verify(self) -> None:
        proofs = list_proofs(verify_hash=True)
        self.assertEqual(len(proofs), 3)
        tiers = [p["tier"] for p in proofs]
        self.assertEqual(tiers, [1, 2, 3])
        for p in proofs:
            self.assertLessEqual(p["leanLineCount"], 10)

    def test_validator_rejects_bad_ref_and_scope_violation(self) -> None:
        proof = load_proof("tier2_ivt_preconnected", verify_hash=True)
        bad_proposal = {
            "schemaVersion": "1.0.0",
            "proposalId": "bad-1",
            "proofId": proof["proofId"],
            "proofHash": proof["proofHash"],
            "modelId": "test",
            "reasoningEffort": "none",
            "world": "Test",
            "medium": "svg",
            "narrativeSummary": "x",
            "coreInsight": "x",
            "correspondence": [
                {
                    "id": "c1",
                    "kind": "object",
                    "visualElement": "Ghost",
                    "formalRefId": "expr_does_not_exist",
                    "scopeId": "scope_root",
                    "explanation": "bad ref",
                    "provenance": "source_derived",
                },
                {
                    "id": "c2",
                    "kind": "assumption",
                    "visualElement": "Leaked witness",
                    "formalRefId": "hyp_hfg",
                    "scopeId": "scope_root",
                    "explanation": "hyp_hfg only exists in scope_witness",
                    "provenance": "source_derived",
                },
            ],
            "claims": [
                {
                    "id": "cl1",
                    "statement": "Bad claim",
                    "formalRefIds": ["hyp_hfg"],
                    "scopeId": "scope_root",
                    "provenance": "source_derived",
                    "preservesQuantifiers": True,
                }
            ],
            "limits": ["none"],
            "alternatives": [{"world": "alt", "whenBetter": "b", "tradeoff": "t"}],
        }
        bad_plan = {
            "schemaVersion": "1.0.0",
            "toolsetVersion": "1.0.0",
            "planId": "p1",
            "proposalId": "bad-1",
            "proofId": proof["proofId"],
            "proofHash": proof["proofHash"],
            "canvas": {"width": 800, "height": 440},
            "operations": [{"id": "op1", "tool": "exec_js_hack", "proofRef": "expr_does_not_exist"}],
            "steps": [],
            "probes": [],
        }
        report = validate_run_bundle(proof, bad_proposal, bad_plan, [])
        self.assertFalse(report["acceptedForRender"])
        codes = {e["code"] for e in report["errors"]}
        self.assertIn("UNKNOWN_FORMAL_REF", codes)
        self.assertIn("SCOPE_VIOLATION", codes)
        self.assertIn("CLAIM_SCOPE_VIOLATION", codes)
        self.assertIn("UNSUPPORTED_TOOL", codes)

    def test_saved_runs_exist_and_summarize(self) -> None:
        runs = list_saved_runs()
        self.assertEqual(len(runs), 6)
        summary = build_experiment_summary(runs)
        self.assertEqual(summary["totalRuns"], 6)
        self.assertIn("gpt-6.2-astra (xhigh)", summary["byModel"])
        self.assertIn("gpt-6.1-terra (medium)", summary["byModel"])
        # Astra passed 3/3 cleanly on both initial and revised drafts
        self.assertEqual(summary["byModel"]["gpt-6.2-astra (xhigh)"]["revisedPassCount"], 3)

    def test_http_server_endpoints(self) -> None:
        server = create_server("127.0.0.1", 0)
        port = server.server_address[1]
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/bootstrap", timeout=5) as resp:
                self.assertEqual(resp.status, 200)
                data = json.loads(resp.read().decode("utf-8"))
                self.assertEqual(len(data["proofs"]), 3)
                self.assertEqual(len(data["runs"]), 6)

            with urllib.request.urlopen(f"http://127.0.0.1:{port}/", timeout=5) as resp:
                self.assertEqual(resp.status, 200)
                html = resp.read().decode("utf-8")
                self.assertIn("Proof Explanation Studio", html)

            # Test replay planner endpoint
            req = urllib.request.Request(
                f"http://127.0.0.1:{port}/api/generate",
                data=json.dumps({"proofId": "tier3_tychonoff_ultrafilter", "learnerBrief": "Test", "mode": "replay"}).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=5) as resp:
                out = json.loads(resp.read().decode("utf-8"))
                self.assertEqual(out["modeUsed"], "cached_replay")
                self.assertTrue(out["validation"]["acceptedForRender"])

            # Test consent enforcement on study submit
            req_no_consent = urllib.request.Request(
                f"http://127.0.0.1:{port}/api/study/submit",
                data=json.dumps({"consentGiven": False}).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with self.assertRaises(urllib.error.HTTPError) as ctx:
                urllib.request.urlopen(req_no_consent, timeout=5)
            self.assertEqual(ctx.exception.code, 400)
        finally:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    unittest.main()
