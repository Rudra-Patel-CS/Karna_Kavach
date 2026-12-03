"""Exercise a deployed API using synthetic data; optional share URL authenticates previews."""
import json
import os
import sys
import httpx

base = sys.argv[1].rstrip("/")
with httpx.Client(timeout=90, follow_redirects=True) as client:
    if os.getenv("KARNA_PREVIEW_URL"):
        client.get(os.environ["KARNA_PREVIEW_URL"]).raise_for_status()
    checks = [
        ("/api/status", None),
        ("/api/ml-status", None),
        ("/api/parse_email", {"rawText": "From: Alice <alice@example.com>\nSubject: Lunch\n\nSee you tomorrow."}),
        ("/api/analyze-url", {"url": "http://192.168.0.1/verify-password"}),
        ("/api/ml-analyze", {"sender": "alice@example.com", "subject": "Lunch", "body": "See you tomorrow at noon."}),
        ("/api/analyze", {"sender": "alice@example.com", "subject": "Lunch", "body": "See you tomorrow at noon."}),
        ("/api/hybrid-analyze", {"sender": "billing@fake-bank.xyz", "subject": "Urgent verify password", "body": "Click http://192.168.0.1/login immediately."}),
    ]
    for route, payload in checks:
        response = client.get(base + route) if payload is None else client.post(base + route, json=payload)
        try:
            data = response.json()
        except ValueError:
            raise RuntimeError(f"{route}: expected JSON, got HTTP {response.status_code}")
        print(route, response.status_code, json.dumps({key: data[key] for key in (
            "status", "hasApiKey", "model_ready", "verdict", "riskScore", "risk_score", "isSimulated", "aiAvailable", "error") if key in data}), flush=True)
        response.raise_for_status()
