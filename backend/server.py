"""Zero-dependency HTTP + JSON API server for Proof Explanation Studio."""
from __future__ import annotations

import argparse
import json
import mimetypes
import re
from datetime import datetime, timezone
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

from .paper_builder import PAPERS_DIR, build_paper_html, compile_run_to_pdf
from .planner import build_experiment_summary, codex_cli_available, generate_or_replay, list_saved_runs
from .renderer_spec import get_tool_catalog_payload
from .schemas import (
    ROOT_DIR,
    STUDY_RESPONSES_DIR,
    list_proofs,
    load_manifest,
    load_proof,
    load_qwen_baseline,
    load_reviewed_baselines,
)
from .validator import validate_run_bundle

FRONTEND_DIR = ROOT_DIR / "frontend"
FONTS_DIR = ROOT_DIR / "presentation" / "assets" / "fonts"


def _json_bytes(payload: Any) -> bytes:
    return json.dumps(payload, ensure_ascii=False, indent=2).encode("utf-8")


def _sanitize_participant_code(raw: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9_-]", "", raw or "")[:24]
    return cleaned or f"P-{datetime.now(timezone.utc).strftime('%H%M%S')}"


class StudioHandler(BaseHTTPRequestHandler):
    server_version = "ProofExplanationStudio/1.0"

    def log_message(self, format: str, *args: Any) -> None:
        # Keep console output concise and readable
        print(f"[Studio] {self.address_string()} - {format % args}")

    def _send_json(self, payload: Any, status: int = HTTPStatus.OK) -> None:
        body = _json_bytes(payload)
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _send_file(self, path: Path) -> None:
        if not path.exists() or not path.is_file():
            self._send_json({"error": "Not found"}, HTTPStatus.NOT_FOUND)
            return
        ctype, _ = mimetypes.guess_type(str(path))
        if path.suffix == ".ttf":
            ctype = "font/ttf"
        elif path.suffix == ".woff2":
            ctype = "font/woff2"
        elif path.suffix == ".woff":
            ctype = "font/woff"
        elif path.suffix == ".js":
            ctype = "application/javascript; charset=utf-8"
        elif path.suffix == ".css":
            ctype = "text/css; charset=utf-8"
        elif path.suffix == ".html":
            ctype = "text/html; charset=utf-8"
        data = path.read_bytes()
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", ctype or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _read_json_body(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0 or length > 2_000_000:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        try:
            if path == "/api/health":
                self._send_json({"ok": True, "codexCliAvailable": codex_cli_available()})
                return

            if path == "/api/bootstrap":
                runs = list_saved_runs()
                summary = build_experiment_summary(runs)
                papers_manifest = {}
                pm_path = PAPERS_DIR / "manifest.json"
                if pm_path.exists():
                    papers_manifest = json.loads(pm_path.read_text(encoding="utf-8"))
                self._send_json({
                    "manifest": load_manifest(),
                    "proofs": list_proofs(verify_hash=True),
                    "toolCatalog": get_tool_catalog_payload(),
                    "runs": runs,
                    "summary": summary,
                    "papers": papers_manifest.get("papers", []),
                    "qwenBaseline": load_qwen_baseline(),
                    "studyProtocol": load_reviewed_baselines(),
                    "studyResponseCount": len(list(STUDY_RESPONSES_DIR.glob("*.json"))) if STUDY_RESPONSES_DIR.exists() else 0,
                })
                return

            if path == "/api/papers":
                pm_path = PAPERS_DIR / "manifest.json"
                data = json.loads(pm_path.read_text(encoding="utf-8")) if pm_path.exists() else {"papers": []}
                self._send_json(data)
                return

            if path.startswith("/api/paper/"):
                rest = path.split("/api/paper/", 1)[1].strip("/")
                parts = rest.split("/")
                if len(parts) != 2:
                    self._send_json({"error": "Expected /api/paper/<proofId>/<slug>.(pdf|html)"}, HTTPStatus.BAD_REQUEST)
                    return
                pid, filename = parts[0], parts[1]
                if not (filename.endswith(".pdf") or filename.endswith(".html")):
                    self._send_json({"error": "Only .pdf or .html paper output supported"}, HTTPStatus.BAD_REQUEST)
                    return
                ext = ".pdf" if filename.endswith(".pdf") else ".html"
                slug = filename[:-len(ext)]
                target = (PAPERS_DIR / pid / filename).resolve()
                if not str(target).startswith(str(PAPERS_DIR.resolve())):
                    self._send_json({"error": "Forbidden"}, HTTPStatus.FORBIDDEN)
                    return
                if not target.exists():
                    # Compile on demand from the saved validated run
                    matching = [
                        r for r in list_saved_runs()
                        if r.get("proofId") == pid and f"{r.get('modelId')}-{r.get('reasoningEffort')}" == slug and not r.get("parseError")
                    ]
                    if not matching:
                        self._send_json({"error": f"No validated run for {pid}/{slug}"}, HTTPStatus.NOT_FOUND)
                        return
                    proof = load_proof(pid, verify_hash=True)
                    if ext == ".html":
                        html_doc = build_paper_html(proof, matching[0], compact_scale=0.95, embed_file_assets=False)
                        body = html_doc.encode("utf-8")
                        self.send_response(HTTPStatus.OK)
                        self.send_header("Content-Type", "text/html; charset=utf-8")
                        self.send_header("Content-Length", str(len(body)))
                        self.end_headers()
                        self.wfile.write(body)
                        return
                    compile_run_to_pdf(proof, matching[0], target)
                if ext == ".pdf":
                    data = target.read_bytes()
                    self.send_response(HTTPStatus.OK)
                    self.send_header("Content-Type", "application/pdf")
                    self.send_header("Content-Disposition", f'inline; filename="{pid}_{slug}.pdf"')
                    self.send_header("Content-Length", str(len(data)))
                    self.end_headers()
                    self.wfile.write(data)
                    return
                self._send_file(target)
                return

            if path == "/api/proofs":
                self._send_json({"proofs": list_proofs(verify_hash=True)})
                return

            if path.startswith("/api/proofs/"):
                pid = path.split("/api/proofs/", 1)[1].strip("/")
                self._send_json(load_proof(pid, verify_hash=True))
                return

            if path == "/api/runs":
                self._send_json({"runs": list_saved_runs()})
                return

            if path == "/api/summary":
                self._send_json(build_experiment_summary())
                return

            if path == "/api/study/responses":
                STUDY_RESPONSES_DIR.mkdir(parents=True, exist_ok=True)
                items = []
                for f in sorted(STUDY_RESPONSES_DIR.glob("*.json")):
                    items.append(json.loads(f.read_text(encoding="utf-8")))
                self._send_json({"count": len(items), "responses": items})
                return

            # Serve bundled Libron fonts for visual consistency with presentation deck
            if path.startswith("/fonts/"):
                fname = Path(path.replace("/fonts/", "", 1)).name
                self._send_file(FONTS_DIR / fname)
                return

            # Static frontend files
            rel = "index.html" if path in ("/", "") else path.lstrip("/")
            candidate = (FRONTEND_DIR / rel).resolve()
            if not str(candidate).startswith(str(FRONTEND_DIR.resolve())):
                self._send_json({"error": "Forbidden"}, HTTPStatus.FORBIDDEN)
                return
            self._send_file(candidate)
        except KeyError as exc:
            self._send_json({"error": str(exc)}, HTTPStatus.NOT_FOUND)
        except Exception as exc:
            self._send_json({"error": str(exc)}, HTTPStatus.INTERNAL_SERVER_ERROR)

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        try:
            body = self._read_json_body()

            if path == "/api/validate":
                proof_id = body.get("proofId")
                if not proof_id:
                    self._send_json({"error": "Missing proofId"}, HTTPStatus.BAD_REQUEST)
                    return
                proof = load_proof(proof_id, verify_hash=True)
                report = validate_run_bundle(
                    proof,
                    body.get("proposal", {}),
                    body.get("renderPlan", {}),
                    body.get("toolRequests", []),
                )
                self._send_json(report)
                return

            if path == "/api/generate":
                proof_id = body.get("proofId")
                if not proof_id:
                    self._send_json({"error": "Missing proofId"}, HTTPStatus.BAD_REQUEST)
                    return
                result = generate_or_replay(
                    proof_id=proof_id,
                    learner_brief=body.get("learnerBrief", ""),
                    model_id=body.get("modelId", "gpt-6.2-astra"),
                    reasoning_effort=body.get("reasoningEffort", "xhigh"),
                    mode=body.get("mode", "auto"),
                )
                self._send_json(result)
                return

            if path == "/api/study/submit":
                if not body.get("consentGiven"):
                    self._send_json({"error": "Explicit informed consent is required before saving responses."}, HTTPStatus.BAD_REQUEST)
                    return
                STUDY_RESPONSES_DIR.mkdir(parents=True, exist_ok=True)
                code = _sanitize_participant_code(body.get("participantCode", ""))
                stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
                record = {
                    "schemaVersion": "1.0.0",
                    "participantCode": code,
                    "submittedAt": datetime.now(timezone.utc).isoformat(),
                    "consentGiven": True,
                    "background": body.get("background", {}),
                    "counterbalanceArm": body.get("counterbalanceArm", "A"),
                    "trials": body.get("trials", []),
                }
                out_path = STUDY_RESPONSES_DIR / f"{stamp}_{code}.json"
                out_path.write_text(json.dumps(record, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
                self._send_json({
                    "saved": True,
                    "file": str(out_path.relative_to(ROOT_DIR)).replace("\\", "/"),
                    "participantCode": code,
                }, HTTPStatus.CREATED)
                return

            self._send_json({"error": "Unknown POST endpoint"}, HTTPStatus.NOT_FOUND)
        except Exception as exc:
            self._send_json({"error": str(exc)}, HTTPStatus.BAD_REQUEST)


def create_server(host: str = "127.0.0.1", port: int = 8000) -> ThreadingHTTPServer:
    return ThreadingHTTPServer((host, port), StudioHandler)


def main() -> None:
    parser = argparse.ArgumentParser(description="Run Proof Explanation Studio locally.")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    srv = create_server(args.host, args.port)
    print(f"Proof Explanation Studio running at http://{args.host}:{args.port}")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down Proof Explanation Studio.")
    finally:
        srv.server_close()


if __name__ == "__main__":
    main()
