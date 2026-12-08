"""Tests verifying all generated formal academic mathematical papers (PDF & HTML) and HTTP endpoints."""
from __future__ import annotations

import json
import threading
import unittest
import urllib.request

import pymupdf

from backend.paper_builder import DEMO_DIR, FORBIDDEN_BLINDED_TOKENS, PAPERS_DIR
from backend.server import create_server


class PaperBuilderTests(unittest.TestCase):
    def test_all_six_pdfs_exist_and_strictly_at_most_two_pages(self) -> None:
        manifest_path = PAPERS_DIR / "manifest.json"
        self.assertTrue(manifest_path.exists(), "papers/manifest.json missing")
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        papers = manifest.get("papers", [])
        self.assertEqual(len(papers), 6)

        for entry in papers:
            self.assertTrue(entry.get("hasDedicatedManuscript"), f"Missing dedicated .paper.json for {entry['runId']}")
            pdf_file = PAPERS_DIR.parent / entry["pdfPath"]
            self.assertTrue(pdf_file.exists(), f"Missing PDF: {pdf_file}")
            raw = pdf_file.read_bytes()
            self.assertTrue(raw.startswith(b"%PDF-"), f"Invalid PDF header in {pdf_file}")

            with pymupdf.open(str(pdf_file)) as doc:
                self.assertGreaterEqual(len(doc), 1)
                self.assertLessEqual(len(doc), 2, f"{pdf_file} exceeded max 2 pages ({len(doc)} pages)")
                full_text = "\n".join(page.get_text() for page in doc)
                self.assertIn("ABSTRACT", full_text.upper())
                self.assertIn("Theorem 1", full_text)
                self.assertIn("Proof.", full_text)
                self.assertIn("References", full_text)
                self.assertIn("[1]", full_text)
                # Ensure KaTeX actually rendered all display math (no raw $$ delimiters left behind)
                self.assertNotIn("$$", full_text, f"Unrendered $$ math found in {pdf_file}")

    def test_all_six_blinded_demo_pdfs_have_zero_model_leakage(self) -> None:
        key_path = DEMO_DIR / "blinding_key.json"
        self.assertTrue(key_path.exists(), "demo/blinding_key.json missing")
        key = json.loads(key_path.read_text(encoding="utf-8"))
        self.assertEqual(len(key.get("papers", [])), 6)
        for entry in key["papers"]:
            pdf_file = PAPERS_DIR.parent / entry["pdfPath"]
            self.assertTrue(pdf_file.exists(), f"Missing blinded PDF: {pdf_file}")
            with pymupdf.open(str(pdf_file)) as doc:
                self.assertLessEqual(len(doc), 2, f"Blinded {pdf_file} exceeded 2 pages")
                full_text = "\n".join(page.get_text() for page in doc)
                low = full_text.lower()
                for forbidden in FORBIDDEN_BLINDED_TOKENS:
                    self.assertNotIn(forbidden, low, f"Leaked '{forbidden}' in blinded PDF {pdf_file}")
                self.assertIn(entry["blindedLabel"], full_text)
                self.assertNotIn("$$", full_text)

    def test_http_paper_endpoints_serve_pdf_html_and_blinded_with_caching(self) -> None:
        server = create_server("127.0.0.1", 0)
        port = server.server_address[1]
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/papers", timeout=5) as resp:
                self.assertEqual(resp.status, 200)
                data = json.loads(resp.read().decode("utf-8"))
                self.assertEqual(len(data["papers"]), 6)

            with urllib.request.urlopen(
                f"http://127.0.0.1:{port}/api/paper/tier3_tychonoff_ultrafilter/gpt-6.2-astra-xhigh.pdf",
                timeout=5,
            ) as resp:
                self.assertEqual(resp.status, 200)
                self.assertEqual(resp.headers.get("Content-Type"), "application/pdf")
                self.assertTrue(resp.read().startswith(b"%PDF-"))

            with urllib.request.urlopen(
                f"http://127.0.0.1:{port}/api/paper/tier2_ivt_preconnected/gpt-6.2-astra-xhigh.html",
                timeout=5,
            ) as resp:
                self.assertEqual(resp.status, 200)
                body = resp.read().decode("utf-8")
                self.assertIn("katex.min.css", body)
                self.assertIn("Theorem 1", body)
                self.assertIn("Proof.", body)

            # Blinded PDF & HTML endpoints + zero leak
            with urllib.request.urlopen(
                f"http://127.0.0.1:{port}/api/blinded-paper/tier3_tychonoff_ultrafilter/paper-b.pdf",
                timeout=5,
            ) as resp:
                self.assertEqual(resp.status, 200)
                self.assertEqual(resp.headers.get("Content-Type"), "application/pdf")
                self.assertTrue(resp.read().startswith(b"%PDF-"))

            req_gz = urllib.request.Request(
                f"http://127.0.0.1:{port}/api/bootstrap",
                headers={"Accept-Encoding": "gzip"},
            )
            with urllib.request.urlopen(req_gz, timeout=5) as resp:
                self.assertEqual(resp.status, 200)
                self.assertEqual(resp.headers.get("Content-Encoding"), "gzip")
                etag = resp.headers.get("ETag")
                self.assertTrue(etag)

            with urllib.request.urlopen(
                f"http://127.0.0.1:{port}/vendor/katex/katex.min.css",
                timeout=5,
            ) as resp:
                self.assertEqual(resp.status, 200)
                self.assertIn("immutable", resp.headers.get("Cache-Control", ""))
        finally:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    unittest.main()
