"""High-performance zero-dependency HTTP/1.1 + JSON API server for Proof Explanation Studio."""
from __future__ import annotations

import argparse
import gzip
import hashlib
import json
import mimetypes
import re
import threading
from datetime import datetime, timezone
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

from . import live, study
from .paper_builder import (
    BLINDING_MAP,
    DEMO_DIR,
    DEMO_PROOF_PREFIX,
    PAPERS_DIR,
    build_paper_html,
    compile_run_to_pdf,
)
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

COMPRESSIBLE_SUFFIXES = {".html", ".css", ".js", ".mjs", ".json", ".svg", ".txt", ".xml", ".md"}
IMMUTABLE_PREFIXES = ("/vendor/", "/fonts/")


def _compact_json_bytes(payload: Any) -> bytes:
    return json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


def _etag_for(data: bytes) -> str:
    return f'W/"{hashlib.blake2b(data, digest_size=12).hexdigest()}"'


def _sanitize_participant_code(raw: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9_-]", "", raw or "")[:24]
    return cleaned or f"P-{datetime.now(timezone.utc).strftime('%H%M%S')}"


class _ResponseCache:
    """Thread-safe in-memory cache for pre-validated JSON endpoints and static/paper files."""

    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._bootstrap_obj: dict[str, Any] | None = None
        self._json_entries: dict[str, tuple[bytes, bytes, str]] = {}
        self._file_entries: dict[Path, tuple[int, int, bytes, bytes | None, str, str]] = {}

    def invalidate_dynamic(self) -> None:
        with self._lock:
            self._bootstrap_obj = None
            self._json_entries.clear()

    def get_bootstrap_obj(self, force_refresh: bool = False) -> dict[str, Any]:
        with self._lock:
            if not force_refresh and self._bootstrap_obj is not None:
                return self._bootstrap_obj

            runs = list_saved_runs()
            summary = build_experiment_summary(runs)
            papers_manifest: dict[str, Any] = {}
            pm_path = PAPERS_DIR / "manifest.json"
            if pm_path.exists():
                papers_manifest = json.loads(pm_path.read_text(encoding="utf-8"))

            blinded_key_path = DEMO_DIR / "blinding_key.json"
            blinded_papers: list[dict[str, Any]] = []
            if blinded_key_path.exists():
                bk = json.loads(blinded_key_path.read_text(encoding="utf-8"))
                blinded_papers = bk.get("papers", [])

            obj = {
                "manifest": load_manifest(),
                "proofs": list_proofs(verify_hash=True),
                "toolCatalog": get_tool_catalog_payload(),
                "runs": runs,
                "summary": summary,
                "papers": papers_manifest.get("papers", []),
                "blindedPapers": blinded_papers,
                "blindingMap": BLINDING_MAP,
                "qwenBaseline": load_qwen_baseline(),
                "studyProtocol": load_reviewed_baselines(),
                "studyCounts": study.counts(STUDY_RESPONSES_DIR),
            }
            self._bootstrap_obj = obj
            self._json_entries.clear()
            return obj

    def get_cached_json(self, key: str, builder: Any, force_refresh: bool = False) -> tuple[bytes, bytes, str]:
        with self._lock:
            if not force_refresh and key in self._json_entries:
                return self._json_entries[key]
            payload = builder()
            raw = _compact_json_bytes(payload)
            gz = gzip.compress(raw, compresslevel=5) if len(raw) > 512 else raw
            etag = _etag_for(raw)
            entry = (raw, gz, etag)
            self._json_entries[key] = entry
            return entry

    def get_cached_file(self, path: Path) -> tuple[bytes, bytes | None, str, str] | None:
        if not path.exists() or not path.is_file():
            return None
        st = path.stat()
        mtime_ns, size = st.st_mtime_ns, st.st_size
        with self._lock:
            cached = self._file_entries.get(path)
            if cached and cached[0] == mtime_ns and cached[1] == size:
                return cached[2], cached[3], cached[4], cached[5]

        raw = path.read_bytes()
        ctype, _ = mimetypes.guess_type(str(path))
        suffix = path.suffix.lower()
        if suffix == ".ttf":
            ctype = "font/ttf"
        elif suffix == ".woff2":
            ctype = "font/woff2"
        elif suffix == ".woff":
            ctype = "font/woff"
        elif suffix in (".js", ".mjs"):
            ctype = "application/javascript; charset=utf-8"
        elif suffix == ".css":
            ctype = "text/css; charset=utf-8"
        elif suffix == ".html":
            ctype = "text/html; charset=utf-8"
        elif suffix == ".pdf":
            ctype = "application/pdf"
        elif suffix == ".svg":
            ctype = "image/svg+xml"
        ctype = ctype or "application/octet-stream"

        gz: bytes | None = None
        if suffix in COMPRESSIBLE_SUFFIXES and len(raw) > 512:
            gz = gzip.compress(raw, compresslevel=5)
        etag = _etag_for(raw)

        with self._lock:
            self._file_entries[path] = (mtime_ns, size, raw, gz, etag, ctype)
        return raw, gz, etag, ctype


_CACHE = _ResponseCache()


def warm_server_cache() -> None:
    """Prepare bootstrap JSON and frontend assets before the first request."""
    _CACHE.get_cached_json("bootstrap", _CACHE.get_bootstrap_obj)
    for rel in ("index.html", "styles.css", "app.js", "svg_renderer.js"):
        p = FRONTEND_DIR / rel
        if p.exists():
            _CACHE.get_cached_file(p)


class StudioHandler(BaseHTTPRequestHandler):
    server_version = "ProofExplanationStudio/2.0"
    protocol_version = "HTTP/1.1"

    def log_message(self, format: str, *args: Any) -> None:
        # Keep console quiet for static assets to avoid Windows terminal I/O blocking
        if args and isinstance(args[0], str) and ("/vendor/" in args[0] or "/fonts/" in args[0]):
            return
        print(f"[Studio] {self.address_string()} - {format % args}")

    def _accepts_gzip(self) -> bool:
        return "gzip" in (self.headers.get("Accept-Encoding") or "").lower()

    def _send_bytes(
        self,
        raw: bytes,
        content_type: str,
        *,
        status: int = HTTPStatus.OK,
        gz: bytes | None = None,
        etag: str | None = None,
        cache_control: str = "no-store",
        extra_headers: dict[str, str] | None = None,
    ) -> None:
        if etag and status == HTTPStatus.OK:
            inm = self.headers.get("If-None-Match")
            if inm and inm.strip() == etag:
                self.send_response(HTTPStatus.NOT_MODIFIED)
                self.send_header("ETag", etag)
                self.send_header("Cache-Control", cache_control)
                if gz is not None:
                    self.send_header("Vary", "Accept-Encoding")
                self.end_headers()
                return

        use_gz = gz is not None and gz is not raw and self._accepts_gzip()
        body = gz if use_gz else raw

        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", cache_control)
        if etag:
            self.send_header("ETag", etag)
        if gz is not None:
            self.send_header("Vary", "Accept-Encoding")
        if use_gz:
            self.send_header("Content-Encoding", "gzip")
        if extra_headers:
            for k, v in extra_headers.items():
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def _send_json(self, payload: Any, status: int = HTTPStatus.OK) -> None:
        raw = _compact_json_bytes(payload)
        gz = gzip.compress(raw, compresslevel=5) if len(raw) > 512 else None
        self._send_bytes(
            raw,
            "application/json; charset=utf-8",
            status=status,
            gz=gz,
            cache_control="no-store",
        )

    def _send_cached_json(self, cache_key: str, builder: Any, force_refresh: bool = False) -> None:
        raw, gz, etag = _CACHE.get_cached_json(cache_key, builder, force_refresh=force_refresh)
        self._send_bytes(
            raw,
            "application/json; charset=utf-8",
            gz=gz if len(raw) > 512 else None,
            etag=etag,
            cache_control="no-cache",
        )

    def _send_file(
        self,
        path: Path,
        *,
        cache_control: str = "public, max-age=60",
        extra_headers: dict[str, str] | None = None,
    ) -> None:
        entry = _CACHE.get_cached_file(path)
        if entry is None:
            self._send_json({"error": "Not found"}, HTTPStatus.NOT_FOUND)
            return
        raw, gz, etag, ctype = entry
        self._send_bytes(
            raw,
            ctype,
            gz=gz,
            etag=etag,
            cache_control=cache_control,
            extra_headers=extra_headers,
        )

    def _read_json_body(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0 or length > 2_000_000:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def _local_live_request(self) -> bool:
        host = self.headers.get("Host", "")
        origin = self.headers.get("Origin")
        return (
            self.client_address[0] in {"127.0.0.1", "::1"}
            and bool(re.fullmatch(r"(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?", host, re.IGNORECASE))
            and (origin is None or origin == f"http://{host}")
        )

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        qs = parse_qs(parsed.query)
        force_refresh = qs.get("refresh", ["0"])[0] == "1"

        try:
            if path == "/api/live" or path.startswith("/api/live/"):
                if not self._local_live_request():
                    self._send_json({"error": "Live generation is available from the local Studio."}, HTTPStatus.FORBIDDEN)
                    return
                if path == "/api/live":
                    self._send_json(live.generation_settings())
                    return
                match = re.fullmatch(r"/api/live/([a-f0-9]{32})(?:/(paper\.(?:html|pdf)))?", path)
                if not match:
                    self._send_json({"error": "Unknown generated result."}, HTTPStatus.NOT_FOUND)
                    return
                run_id, filename = match.groups()
                folder = live.LIVE_DIR / run_id
                if not (folder / "result.json").is_file():
                    self._send_json({"error": "Generated result was not found on this computer."}, HTTPStatus.NOT_FOUND)
                    return
                headers = None
                if filename == "paper.pdf":
                    headers = {"Content-Disposition": 'attachment; filename="proof-explanation.pdf"'}
                if filename == "paper.html":
                    headers = {"Content-Security-Policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; "
                               "script-src 'self' 'unsafe-inline'; frame-ancestors 'self'; base-uri 'none'"}
                self._send_file(folder / (filename or "result.json"), cache_control="no-store", extra_headers=headers)
                return

            if path == "/api/health":
                self._send_json({"ok": True, "codexCliAvailable": codex_cli_available()})
                return

            if path == "/api/bootstrap":
                self._send_cached_json(
                    "bootstrap",
                    lambda: _CACHE.get_bootstrap_obj(force_refresh=force_refresh),
                    force_refresh=force_refresh,
                )
                return

            if path == "/api/papers":
                self._send_cached_json(
                    "papers",
                    lambda: {"papers": _CACHE.get_bootstrap_obj(force_refresh=force_refresh)["papers"]},
                    force_refresh=force_refresh,
                )
                return

            if path.startswith("/api/blinded-paper/"):
                rest = path.split("/api/blinded-paper/", 1)[1].strip("/")
                parts = rest.split("/")
                if len(parts) != 2:
                    self._send_json(
                        {"error": "Expected /api/blinded-paper/<proofId>/<paper-a|paper-b>.(pdf|html)"},
                        HTTPStatus.BAD_REQUEST,
                    )
                    return
                pid, filename = parts[0], parts[1]
                if not (filename.endswith(".pdf") or filename.endswith(".html")):
                    self._send_json({"error": "Only .pdf or .html supported"}, HTTPStatus.BAD_REQUEST)
                    return
                ext = ".pdf" if filename.endswith(".pdf") else ".html"
                slot = filename[: -len(ext)]
                if pid not in BLINDING_MAP or slot not in BLINDING_MAP[pid]:
                    self._send_json({"error": f"Unknown blinded paper {pid}/{slot}"}, HTTPStatus.NOT_FOUND)
                    return

                label = "Paper A" if slot == "paper-a" else "Paper B"
                if ext == ".pdf":
                    prefix = DEMO_PROOF_PREFIX[pid]
                    slot_file = "Paper_A" if slot == "paper-a" else "Paper_B"
                    target = (DEMO_DIR / "blinded_pdfs" / f"{prefix}_{slot_file}.pdf").resolve()
                    if not target.exists():
                        slug = BLINDING_MAP[pid][slot]
                        runs = _CACHE.get_bootstrap_obj()["runs"]
                        matching = [
                            r for r in runs
                            if r.get("proofId") == pid
                            and f"{r.get('modelId')}-{r.get('reasoningEffort')}" == slug
                            and not r.get("parseError")
                        ]
                        if not matching:
                            self._send_json({"error": "Run missing"}, HTTPStatus.NOT_FOUND)
                            return
                        proof = load_proof(pid, verify_hash=True)
                        compile_run_to_pdf(proof, matching[0], target, blinded_label=label)
                    self._send_file(
                        target,
                        cache_control="public, max-age=300",
                        extra_headers={"Content-Disposition": f'inline; filename="{target.name}"'},
                    )
                    return

                target_html = (DEMO_DIR / "blinded_html" / pid / f"{slot}.html").resolve()
                if target_html.exists():
                    self._send_file(target_html, cache_control="public, max-age=300")
                    return
                slug = BLINDING_MAP[pid][slot]
                runs = _CACHE.get_bootstrap_obj()["runs"]
                matching = [
                    r for r in runs
                    if r.get("proofId") == pid
                    and f"{r.get('modelId')}-{r.get('reasoningEffort')}" == slug
                    and not r.get("parseError")
                ]
                if not matching:
                    self._send_json({"error": "Run missing"}, HTTPStatus.NOT_FOUND)
                    return
                proof = load_proof(pid, verify_hash=True)
                html_bytes = build_paper_html(
                    proof, matching[0], compact_scale=1.0, embed_file_assets=False, blinded_label=label
                ).encode("utf-8")
                self._send_bytes(
                    html_bytes,
                    "text/html; charset=utf-8",
                    gz=gzip.compress(html_bytes, compresslevel=5),
                    etag=_etag_for(html_bytes),
                    cache_control="public, max-age=300",
                )
                return

            if path.startswith("/api/paper/"):
                rest = path.split("/api/paper/", 1)[1].strip("/")
                parts = rest.split("/")
                if len(parts) != 2:
                    self._send_json(
                        {"error": "Expected /api/paper/<proofId>/<slug>.(pdf|html)"},
                        HTTPStatus.BAD_REQUEST,
                    )
                    return
                pid, filename = parts[0], parts[1]
                if not (filename.endswith(".pdf") or filename.endswith(".html")):
                    self._send_json({"error": "Only .pdf or .html paper output supported"}, HTTPStatus.BAD_REQUEST)
                    return
                ext = ".pdf" if filename.endswith(".pdf") else ".html"
                slug = filename[: -len(ext)]
                target = (PAPERS_DIR / pid / filename).resolve()
                if not str(target).startswith(str(PAPERS_DIR.resolve())):
                    self._send_json({"error": "Forbidden"}, HTTPStatus.FORBIDDEN)
                    return
                if not target.exists():
                    runs = _CACHE.get_bootstrap_obj()["runs"]
                    matching = [
                        r for r in runs
                        if r.get("proofId") == pid
                        and f"{r.get('modelId')}-{r.get('reasoningEffort')}" == slug
                        and not r.get("parseError")
                    ]
                    if not matching:
                        self._send_json({"error": f"No validated run for {pid}/{slug}"}, HTTPStatus.NOT_FOUND)
                        return
                    proof = load_proof(pid, verify_hash=True)
                    if ext == ".html":
                        html_bytes = build_paper_html(
                            proof, matching[0], compact_scale=0.95, embed_file_assets=False
                        ).encode("utf-8")
                        self._send_bytes(
                            html_bytes,
                            "text/html; charset=utf-8",
                            gz=gzip.compress(html_bytes, compresslevel=5),
                            etag=_etag_for(html_bytes),
                            cache_control="public, max-age=300",
                        )
                        return
                    compile_run_to_pdf(proof, matching[0], target)
                if ext == ".pdf":
                    self._send_file(
                        target,
                        cache_control="public, max-age=300",
                        extra_headers={"Content-Disposition": f'inline; filename="{pid}_{slug}.pdf"'},
                    )
                    return
                self._send_file(target, cache_control="public, max-age=300")
                return

            if path == "/api/proofs":
                self._send_cached_json(
                    "proofs",
                    lambda: {"proofs": _CACHE.get_bootstrap_obj(force_refresh=force_refresh)["proofs"]},
                    force_refresh=force_refresh,
                )
                return

            if path.startswith("/api/proofs/"):
                pid = path.split("/api/proofs/", 1)[1].strip("/")
                proofs = _CACHE.get_bootstrap_obj()["proofs"]
                match = next((p for p in proofs if p["proofId"] == pid), None)
                if match is None:
                    raise KeyError(f"Unknown proofId: {pid}")
                self._send_json(match)
                return

            if path == "/api/runs":
                self._send_cached_json(
                    "runs",
                    lambda: {"runs": _CACHE.get_bootstrap_obj(force_refresh=force_refresh)["runs"]},
                    force_refresh=force_refresh,
                )
                return

            if path == "/api/summary":
                self._send_cached_json(
                    "summary",
                    lambda: _CACHE.get_bootstrap_obj(force_refresh=force_refresh)["summary"],
                    force_refresh=force_refresh,
                )
                return

            if path == "/api/study/responses":
                self._send_json({"count": study.counts(STUDY_RESPONSES_DIR)["total"]})
                return

            # Serve bundled fonts with long-lived immutable cache headers
            if path.startswith("/fonts/"):
                fname = Path(path.replace("/fonts/", "", 1)).name
                self._send_file(FONTS_DIR / fname, cache_control="public, max-age=31536000, immutable")
                return

            # Static frontend files
            rel = "index.html" if path in ("/", "") else path.lstrip("/")
            candidate = (FRONTEND_DIR / rel).resolve()
            if not str(candidate).startswith(str(FRONTEND_DIR.resolve())):
                self._send_json({"error": "Forbidden"}, HTTPStatus.FORBIDDEN)
                return
            cc = (
                "public, max-age=31536000, immutable"
                if path.startswith(IMMUTABLE_PREFIXES)
                else "no-cache"
                if rel == "index.html"
                else "public, max-age=60"
            )
            self._send_file(candidate, cache_control=cc)
        except KeyError as exc:
            self._send_json({"error": str(exc)}, HTTPStatus.NOT_FOUND)
        except Exception as exc:
            self._send_json({"error": str(exc)}, HTTPStatus.INTERNAL_SERVER_ERROR)

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        try:
            if path == "/api/live" and (
                not self._local_live_request() or self.headers.get_content_type() != "application/json"
            ):
                self._send_json({"error": "Send generation requests from the local Studio."}, HTTPStatus.FORBIDDEN)
                return
            body = self._read_json_body()

            if path == "/api/live":
                if not isinstance(body, dict):
                    raise ValueError("Expected a JSON object with Lean code and model settings.")
                result = live.generate_explanation(
                    body.get("source"), body.get("model"), body.get("effort"), body.get("audience", ""),
                )
                self._send_json(result, HTTPStatus.CREATED)
                return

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
                if body.get("consentGiven") is not True:
                    self._send_json(
                        {"error": "Explicit informed consent is required before saving responses."},
                        HTTPStatus.BAD_REQUEST,
                    )
                    return
                STUDY_RESPONSES_DIR.mkdir(parents=True, exist_ok=True)
                code = _sanitize_participant_code(body.get("participantCode", ""))
                stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
                record = {
                    "schemaVersion": "2.0.0",
                    "participantCode": code,
                    "submittedAt": datetime.now(timezone.utc).isoformat(),
                    "consentGiven": True,
                    "studyTrack": body["studyTrack"],
                    "background": body.get("background", {}),
                    "counterbalanceArm": body.get("counterbalanceArm", "Group 1"),
                    "trials": body.get("trials", []),
                }
                if record["studyTrack"] == "interactive_svg":
                    out_path = STUDY_RESPONSES_DIR / f"{stamp}_{code}.json"
                    out_path.write_text(json.dumps(record, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
                else:
                    out_path = study.save(STUDY_RESPONSES_DIR, record)
                _CACHE.invalidate_dynamic()
                self._send_json(
                    {
                        "saved": True,
                        "file": f"runs/study_responses/{out_path.name}",
                        "participantCode": code,
                    },
                    HTTPStatus.CREATED,
                )
                return

            self._send_json({"error": "Unknown POST endpoint"}, HTTPStatus.NOT_FOUND)
        except live.GenerationError as exc:
            self._send_json({"error": str(exc)}, HTTPStatus.BAD_GATEWAY)
        except Exception as exc:
            self._send_json({"error": str(exc)}, HTTPStatus.BAD_REQUEST)


def create_server(host: str = "127.0.0.1", port: int = 8000) -> ThreadingHTTPServer:
    study.initialize(STUDY_RESPONSES_DIR)
    return ThreadingHTTPServer((host, port), StudioHandler)


def main() -> None:
    parser = argparse.ArgumentParser(description="Run Proof Explanation Studio locally.")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    warm_server_cache()
    srv = create_server(args.host, args.port)
    print(f"Proof Explanation Studio running at http://{args.host}:{args.port} (cache warmed)")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down Proof Explanation Studio.")
    finally:
        srv.server_close()


if __name__ == "__main__":
    main()
