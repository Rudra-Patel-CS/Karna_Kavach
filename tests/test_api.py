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

    def test_upload_chunked_multi_csv_zip(self):
        import csv
        import io
        import zipfile

        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
            for name in ("a.csv", "b.csv"):
                text = io.StringIO()
                writer = csv.writer(text)
                writer.writerow(["sender", "subject", "body", "label"])
                writer.writerow(["a@example.com", f"Hi {name}", f"Legitimate message {name}", "legitimate"])
                writer.writerow(["b@evil.xyz", f"Verify {name}", f"Click to verify your account {name}", "phishing"])
                archive.writestr(name, text.getvalue())
        payload = buffer.getvalue()
        split = max(1, len(payload) // 2)

        with tempfile.TemporaryDirectory() as tmp:
            with patch.object(api, "DATA_DIR", Path(tmp)), \
                    patch.object(api, "MODELS_DIR", Path(tmp) / "models"):
                for index, chunk in enumerate((payload[:split], payload[split:])):
                    response = self.client.post(
                        f"/api/ml-upload-chunk?uploadId=chunktest123&index={index}&total=2&filename=set.zip",
                        content=chunk, headers={"content-type": "application/octet-stream"})
                    self.assertEqual(response.status_code, 200, response.text)
                response = self.client.post("/api/ml-upload-finalize",
                                            json={"uploadId": "chunktest123", "total": 2,
                                                  "filename": "set.zip"})
        self.assertEqual(response.status_code, 200, response.text)
        result = response.json()
        self.assertEqual(result["csv_files_count"], 2)
        self.assertEqual(result["rows"], 4)

    def test_upload_accepts_phish_label_and_email_content_schema(self):
        """Regression: user datasets use phish_label/email_content/url_raw."""
        import csv
        import io
        import json
        import zipfile

        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
            text = io.StringIO()
            writer = csv.writer(text)
            writer.writerow(["id", "url_raw", "phish_label", "email_content",
                             "strategy", "url_category", "datasource", "model_used"])
            for index in range(4):
                payload = {
                    "sender": f"user{index}@example.com",
                    "subject": f"Account notice {index}",
                    "body": ("Click here to verify your account" if index % 2
                             else "Weekly newsletter, nothing to do"),
                }
                writer.writerow([
                    index, f"http://example{index}.com/login", index % 2,
                    json.dumps(payload), "urgency", "login", "synthetic", "test",
                ])
            archive.writestr("core_emails.csv", text.getvalue())

        with tempfile.TemporaryDirectory() as tmp:
            with patch.object(api, "DATA_DIR", Path(tmp)), \
                    patch.object(api, "MODELS_DIR", Path(tmp) / "models"):
                for script in ("dataset_upload_lite.py", "dataset_upload_cli.py"):
                    with patch.object(api, "UPLOAD_SCRIPT", script):
                        response = self.client.post(
                            "/api/ml-upload-dataset?filename=core_emails.zip",
                            content=buffer.getvalue(),
                            headers={"content-type": "application/octet-stream"})
                    self.assertEqual(response.status_code, 200,
                                     f"{script}: {response.text}")
                    result = response.json()
                    self.assertEqual(result["rows"], 4, script)
                    self.assertEqual(result["n_phishing"], 2, script)
                    self.assertEqual(result["n_legitimate"], 2, script)
                    self.assertEqual(result["skipped_files"], [], script)

    def test_unknown_api_does_not_serve_html(self):
        self.assertEqual(self.client.get("/api/not-a-route").status_code, 404)

    def test_public_config_excludes_gemini(self):
        with patch.dict(os.environ, {"GEMINI_API_KEY": "private-sentinel"}):
            response = self.client.get("/firebase-config.js")
            self.assertEqual(response.status_code, 200)
            self.assertNotIn("private-sentinel", response.text)


if __name__ == "__main__":
    unittest.main()
