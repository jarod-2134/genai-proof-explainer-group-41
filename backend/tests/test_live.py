import json
import os
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path
from unittest.mock import patch

from backend import live
from backend.server import create_server


class LiveGenerationTests(unittest.TestCase):
    source = "theorem custom : True := by\n  trivial -- <verbatim>"
    draft = {
        "title": "A proof of True",
        "abstract": "The example proves the proposition True.",
        "statement": "True is inhabited.",
        "steps": [{"line": 2, "label": "Close the goal", "explanation": "Use the trivial tactic."}],
        "scopeNote": "",
    }

    def test_generate_and_reopen_custom_source(self):
        response_patches = patch.multiple(live, LIVE_DIR=Path(self.folder.name))
        with response_patches, patch.dict(os.environ, {"OPENAI_API_KEY": "test", "STUDIO_MODELS": "test-model"}):
            with patch.object(live, "_request_explanation", return_value=self.draft) as provider, patch.object(
                live, "compile_run_to_pdf", side_effect=ImportError
            ):
                data = self.post()
            provider.assert_called_once_with("api", "test-model", "medium", self.source, "Beginner")
            self.assertEqual(data["source"], self.source)
            self.assertEqual(data["steps"][0]["sourceLine"], "  trivial -- <verbatim>")
            self.assertEqual(data["scopeNote"], "")
            self.assertIsNone(data["pdfUrl"])
            with urllib.request.urlopen(self.base + "/api/live/" + data["id"]) as saved:
                self.assertEqual(json.load(saved), data)
            with urllib.request.urlopen(self.base + data["paperUrl"]) as paper:
                html = paper.read().decode("utf-8")
                self.assertIn("Kernel unchecked", html)
                self.assertIn("&lt;verbatim&gt;", html)

    def test_invalid_source_links_are_not_published(self):
        draft = {**self.draft, "steps": [{**self.draft["steps"][0], "line": 3}]}
        with patch.object(live, "LIVE_DIR", Path(self.folder.name)), patch.dict(
            os.environ, {"OPENAI_API_KEY": "test", "STUDIO_MODELS": "test-model"}
        ), patch.object(live, "_request_explanation", return_value=draft):
            with self.assertRaises(urllib.error.HTTPError) as response:
                self.post()
            with response.exception as error:
                self.assertEqual(error.code, 502)
                self.assertIn("invalid Lean line", json.load(error)["error"])
            self.assertEqual(list(Path(self.folder.name).iterdir()), [])

    def test_paper_figure_requires_a_walkthrough_reference(self):
        with patch.object(live, "LIVE_DIR", Path(self.folder.name)), patch.dict(
            os.environ, {"OPENAI_API_KEY": "test", "STUDIO_MODELS": "test-model"}
        ), patch.object(live, "compile_run_to_pdf", side_effect=ImportError):
            for line, expected in ((2, True), (1, False)):
                figure = {"kind": "plot", "line": line, "caption": "An illustration <caption>",
                          "domain": [0, 2], "coefficients": [0, 0, 1], "target": 1}
                with patch.object(live, "_request_explanation", return_value={**self.draft, "figure": figure}):
                    result = self.post()
                with urllib.request.urlopen(self.base + result["paperUrl"]) as paper:
                    html = paper.read().decode("utf-8")
                self.assertEqual('<figure class="paper-figure">' in html, expected)
                if expected:
                    self.assertIn("An illustration &lt;caption&gt; (Lean line 2)", html)
                self.assertNotIn("figure", result)

    def test_cross_origin_requests_do_not_reach_provider(self):
        with patch.object(live, "_request_explanation") as provider:
            with self.assertRaises(urllib.error.HTTPError) as response:
                self.post(origin="https://example.com")
            with response.exception as error:
                self.assertEqual(error.code, 403)
            provider.assert_not_called()

    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.addCleanup(self.folder.cleanup)
        server = create_server("127.0.0.1", 0)
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.base = f"http://127.0.0.1:{server.server_port}"

    def post(self, **headers):
        data = {"source": self.source, "model": "test-model", "effort": "medium", "audience": "Beginner"}
        request = urllib.request.Request(
            self.base + "/api/live", json.dumps(data).encode(), {"Content-Type": "application/json", **headers},
        )
        with urllib.request.urlopen(request, timeout=5) as response:
            self.assertEqual(response.status, 201)
            return json.load(response)
