import sys
import json
import os

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from inference.predict import predict_email

if __name__ == "__main__":
    if hasattr(sys.stdin, 'reconfigure'):
        sys.stdin.reconfigure(encoding='utf-8', errors='replace')
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    if hasattr(sys.stderr, 'reconfigure'):
        sys.stderr.reconfigure(encoding='utf-8', errors='replace')

    try:
        input_data = sys.stdin.read().lstrip("\ufeff")
        if not input_data:
            print(json.dumps({"error": "No input provided"}))
            sys.exit(1)
        data = json.loads(input_data)
        
        sender = data.get("sender", "")
        subject = data.get("subject", "")
        body = data.get("body", "")
        
        result = predict_email(sender, subject, body)

        # Continuous learning: every confident prediction becomes a future
        # training sample, even when the user submits no feedback.
        try:
            from auto_learning import record_prediction
            record_prediction(
                sender, subject, body,
                result.get("prediction", ""),
                result.get("confidence_score", 0),
                source="ml_analyze",
            )
        except Exception:
            pass

        print(json.dumps(result))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)
