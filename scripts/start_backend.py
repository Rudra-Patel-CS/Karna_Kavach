"""Initialize persistent data and model files before starting the Docker backend."""
import os
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "karnakavach_backend"
DATA = Path(os.getenv("KARNA_DATA_DIR") or str(SOURCE)).resolve()
DATA.mkdir(parents=True, exist_ok=True)
(DATA / "models").mkdir(exist_ok=True)
for name in ("dataset.csv",):
    if not (DATA / name).exists():
        shutil.copy2(SOURCE / name, DATA / name)
if not all((DATA / "models" / name).exists() for name in ("phishing_model.pkl", "tfidf_vectorizer.pkl")):
    subprocess.run([sys.executable, str(SOURCE / "retrain_cli.py")], cwd=ROOT, check=True)
if "--setup-only" not in sys.argv:
    os.chdir(ROOT)
    os.execvp("node", ["node", "dist/server.cjs"])
