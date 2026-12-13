import json
import re
import unittest
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]


class PwaContractTests(unittest.TestCase):
    def test_manifest_is_linked_and_declares_installable_icons(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertRegex(html, r'<link[^>]+rel="manifest"[^>]+href="/manifest\.webmanifest"')
        manifest = json.loads((ROOT / "public/manifest.webmanifest").read_text(encoding="utf-8"))
        self.assertEqual(manifest["start_url"], "/")
        self.assertEqual(manifest["scope"], "/")
        self.assertEqual(manifest["display"], "standalone")
        for icon in manifest["icons"]:
            path = ROOT / "public" / icon["src"].lstrip("/")
            self.assertTrue(path.is_file(), f"Missing PWA icon: {path}")
            with Image.open(path) as image:
                self.assertEqual(image.size, tuple(int(n) for n in icon["sizes"].split("x")))
                self.assertEqual(image.format, "PNG")

    def test_production_worker_registration_is_guarded(self):
        entry = (ROOT / "src/main.tsx").read_text(encoding="utf-8")
        self.assertRegex(entry, r"import\.meta\.env\.PROD[\s\S]*navigator\.serviceWorker\.register\('/sw\.js'")

    def test_worker_precaches_build_inventory_and_never_intercepts_api(self):
        vite = (ROOT / "vite.config.ts").read_text(encoding="utf-8")
        worker = (ROOT / "public/sw.js").read_text(encoding="utf-8")
        self.assertIn("manifest: 'assets-manifest.json'", vite)
        self.assertIn("/assets-manifest.json", worker)
        self.assertRegex(worker, r"url\.pathname === '/api' \|\| url\.pathname\.startsWith\('/api/'\)")
        self.assertRegex(worker, r"if \(url\.pathname === '/api'[\s\S]{0,160}return;")
        self.assertRegex(worker, r"await cache\.match\('/'\)")

    def test_initial_html_has_crawler_readable_content_without_guessing_domain(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn('id="seo-prerender"', html)
        self.assertIn("48 € por persona", html)
        self.assertNotRegex(html, r'<link[^>]+rel="canonical"')
        self.assertNotRegex(html, r'<meta[^>]+(?:og:url|twitter:url)')

    def test_built_inventory_points_to_real_javascript_assets_when_present(self):
        inventory_path = ROOT / "dist/assets-manifest.json"
        if not inventory_path.exists():
            self.skipTest("Run pnpm build to validate emitted assets.")
        inventory = json.loads(inventory_path.read_text(encoding="utf-8"))
        files = {entry["file"] for entry in inventory.values() if isinstance(entry, dict) and isinstance(entry.get("file"), str)}
        self.assertTrue(any(path.endswith(".js") for path in files))
        for path in files:
            self.assertTrue((ROOT / "dist" / path).is_file(), f"Missing built asset: {path}")


if __name__ == "__main__":
    unittest.main(verbosity=2)
