"""API regressions: run python -m unittest discover -s tests."""
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
import api.index as api
from api.index import app
from api.index import ensure_model, predict


class ApiTests(unittest.TestCase):
    def test_cold_start_without_committed_model(self):
        with patch.object(predict, "_model", None), patch.object(predict, "_vectorizer", None), patch.object(predict, "load_artifacts", side_effect=FileNotFoundError):
            ensure_model()
            self.assertIsNotNone(predict._model)
            self.assertIsNotNone(predict._vectorizer)

    def setUp(self):
        self.env = patch.dict(os.environ, {"API_BACKEND_URL": "", "GEMINI_API_KEY": ""})
        self.env.start()
        self.client = TestClient(app)

    def tearDown(self):
        self.client.close()
        self.env.stop()

    def test_status_and_missing_ai(self):
        self.assertFalse(self.client.get("/api/status").json()["hasApiKey"])
        response = self.client.post("/api/analyze", json={"body": "Hello"})
        self.assertEqual(response.status_code, 503)
        self.assertIn("error", response.json())

    def test_parser(self):
        response = self.client.post("/api/parse_email", json={"rawText": "From: Alice <alice@example.com>\nSubject: Meeting\n\nSee you tomorrow."})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["subject"], "Meeting")

    def test_url_validation_and_risk(self):
        self.assertEqual(self.client.post("/api/analyze-url", json={"url": "garbage"}).status_code, 400)
        safe = self.client.post("/api/analyze-url", json={"url": "https://example.com"}).json()
        risky = self.client.post("/api/analyze-url", json={"url": "http://192.168.0.1/verify-password"}).json()
        self.assertGreater(risky["risk_score"], safe["risk_score"])

    def test_ml_and_hybrid_without_ai(self):
        payload = {"sender": "billing@fake-bank.xyz", "subject": "Urgent account suspended",
                   "body": "Verify your password immediately at http://192.168.0.1/login"}
        response = self.client.post("/api/ml-analyze", json=payload)
        self.assertEqual(response.status_code, 200)
        self.assertIn("verdict", response.json())
        result = self.client.post("/api/hybrid-analyze", json=payload).json()
        self.assertFalse(result["aiAvailable"])
        self.assertIsNone(result["comparison"]["agreement"])
        self.assertEqual(result["scoreBreakdown"]["weights"]["ai"], 0)

    def test_training_endpoints_are_available(self):
        self.assertTrue(self.client.get("/api/ml-status").json()["persistent_training"])
        with tempfile.TemporaryDirectory() as tmp:
            with patch.object(api, "DATA_DIR", Path(tmp)), \
                    patch.object(api, "MODELS_DIR", Path(tmp) / "models"):
                response = self.client.post("/api/ml-retrain", json={"useUploaded": True})
        self.assertEqual(response.status_code, 400)
        self.assertIn("uploaded dataset", response.json()["error"])

    def test_unknown_api_does_not_serve_html(self):
        self.assertEqual(self.client.get("/api/not-a-route").status_code, 404)

    def test_public_config_excludes_gemini(self):
        with patch.dict(os.environ, {"GEMINI_API_KEY": "private-sentinel"}):
            response = self.client.get("/firebase-config.js")
            self.assertEqual(response.status_code, 200)
            self.assertNotIn("private-sentinel", response.text)


if __name__ == "__main__":
    unittest.main()
