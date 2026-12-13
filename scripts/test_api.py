#!/usr/bin/env python3
"""Contract tests for Blue Sail's real Java HTTP API; uses only the Python stdlib."""

from __future__ import annotations

import json
import os
import socket
import subprocess
import tempfile
import time
import unittest
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1]
JAVA_SOURCE = ROOT / "backend/src/main/java/com/bluesail/api/Main.java"


def available_port() -> int:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


class ApiContractTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.temp_dir = tempfile.TemporaryDirectory(prefix="bluesail-api-test-")
        cls.port = available_port()
        subprocess.run(
            ["javac", "-encoding", "UTF-8", "-d", cls.temp_dir.name, str(JAVA_SOURCE)],
            cwd=ROOT,
            check=True,
            capture_output=True,
            text=True,
        )
        env = os.environ.copy()
        env["JAVA_PORT"] = str(cls.port)
        cls.process = subprocess.Popen(
            ["java", "-cp", cls.temp_dir.name, "com.bluesail.api.Main"],
            cwd=ROOT,
            env=env,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.PIPE,
            text=True,
        )
        cls.base_url = f"http://127.0.0.1:{cls.port}"
        deadline = time.monotonic() + 10
        while time.monotonic() < deadline:
            if cls.process.poll() is not None:
                error = cls.process.stderr.read() if cls.process.stderr else ""
                raise RuntimeError(f"Java API exited before becoming ready: {error}")
            try:
                with urlopen(f"{cls.base_url}/api/health", timeout=0.3) as response:
                    if response.status == 200:
                        return
            except (OSError, URLError):
                time.sleep(0.1)
        raise RuntimeError("Java API did not become ready within 10 seconds")

    @classmethod
    def tearDownClass(cls) -> None:
        cls.process.terminate()
        try:
            cls.process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            cls.process.kill()
            cls.process.wait(timeout=5)
        cls.temp_dir.cleanup()

    def get_json(self, path: str) -> tuple[dict, object]:
        with urlopen(f"{self.base_url}{path}", timeout=3) as response:
            self.assertEqual(response.status, 200)
            self.assertIn("application/json", response.headers.get("Content-Type", ""))
            self.assertEqual(response.headers.get("X-Content-Type-Options"), "nosniff")
            return json.loads(response.read()), response.headers

    def test_health_is_json_and_live(self) -> None:
        body, headers = self.get_json("/api/health")
        self.assertIs(body.get("ok"), True)
        self.assertEqual(body.get("service"), "blue-sail-java-api")
        self.assertIn("max-age=300", headers.get("Cache-Control", ""))

    def test_tour_contract_matches_published_offer(self) -> None:
        body, _ = self.get_json("/api/tour")
        self.assertEqual((body["durationHours"], body["lengthMetres"], body["beamMetres"]), (4, 23, 8))
        self.assertEqual((body["capacity"], body["priceEUR"]), (123, 48))
        self.assertEqual([slot["time"] for slot in body["departures"]], ["10:45", "15:00", "19:00"])
        self.assertTrue(all(slot["weekday"] == "Saturday" for slot in body["departures"]))
        self.assertTrue(body["bookingUrl"].startswith("https://fareharbor.com/"))
        self.assertTrue(body["source"].startswith("https://bluesailcostabrava.com/"))
        self.assertIn("15 minutos", body["boarding"])
        self.assertFalse(any(key in body for key in ("availability", "availableSeats", "paymentStatus")))

    def test_route_is_clearly_indicative(self) -> None:
        body, _ = self.get_json("/api/route")
        self.assertIs(body["indicative"], True)
        self.assertIn("orientativos", body["disclaimer"])
        self.assertEqual(
            [stop["name"] for stop in body["stops"]],
            ["Lloret de Mar", "Navegación de ida", "Parada en una cala", "Regreso a Lloret de Mar"],
        )
        self.assertNotIn("Cala Llevadó", str(body))
        self.assertNotIn("Cueva de Napoleón", str(body))

    def test_unsupported_methods_are_rejected_consistently(self) -> None:
        for path in ("/api/health", "/api/tour", "/api/route"):
            request = Request(f"{self.base_url}{path}", method="POST")
            with self.subTest(path=path), self.assertRaises(HTTPError) as raised:
                urlopen(request, timeout=3)
            self.assertEqual(raised.exception.code, 405)
            self.assertEqual(raised.exception.headers.get("Allow"), "GET, HEAD")
            self.assertEqual(json.loads(raised.exception.read()), {"error": "method_not_allowed"})

    def test_unknown_resources_and_prefix_lookalikes_return_404(self) -> None:
        for path in ("/api/unknown", "/api/tour/extra", "/api/route/extra"):
            with self.subTest(path=path), self.assertRaises(HTTPError) as raised:
                urlopen(f"{self.base_url}{path}", timeout=3)
            self.assertEqual(raised.exception.code, 404)
            self.assertEqual(json.loads(raised.exception.read()), {"error": "not_found"})

    def test_head_is_supported_without_a_response_body(self) -> None:
        request = Request(f"{self.base_url}/api/tour", method="HEAD")
        with urlopen(request, timeout=3) as response:
            self.assertEqual(response.status, 200)
            self.assertIn("application/json", response.headers.get("Content-Type", ""))
            self.assertEqual(response.read(), b"")


if __name__ == "__main__":
    unittest.main(verbosity=2)
