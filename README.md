# 🛡️ KarnaKavach

**AI & Machine Learning Based Phishing Email and Malicious URL Detection Platform**

KarnaKavach is an intelligent cybersecurity platform designed to detect phishing emails and malicious URLs using a hybrid approach that combines Rule-Based Detection, Machine Learning, and Google Gemini AI. The application provides detailed threat analysis, secure authentication, scan history, user feedback, and a retraining pipeline to continuously improve the machine learning model.

---

# ✨ Features

- 📧 Phishing Email Analysis
- 🔗 Malicious URL Detection
- 🤖 Google Gemini AI Analysis
- 🧠 Machine Learning Prediction (TF-IDF + Logistic Regression)
- 🛡️ Hybrid Threat Detection
- 📊 Interactive Dashboard
- 🔐 Firebase Authentication (Email, Google & GitHub)
- ☁️ Firebase Firestore Database
- 📝 Scan History
- 👍 User Feedback System
- 🔄 Machine Learning Retraining Pipeline
- 📄 Security Report Generation
- 📱 Responsive User Interface

---

# 🏗️ Technology Stack

| Category | Technologies |
|----------|--------------|
| Frontend | React.js, TypeScript, Vite, Tailwind CSS |
| Backend | Python, Node.js |
| Machine Learning | Scikit-learn, TF-IDF, Logistic Regression |
| Artificial Intelligence | Google Gemini API |
| Database | Firebase Firestore |
| Authentication | Firebase Authentication |
| Deployment | Vercel |
| Development Tools | Git, GitHub, VS Code |

---

# 📂 Project Structure

```text
KarnaKavach/
│
├── src/
│   ├── components/
│   ├── services/
│   ├── hooks/
│   ├── types/
│   ├── utils/
│   └── assets/
│
├── karnakavach_backend/
│   ├── preprocessing/
│   ├── feature_engineering/
│   ├── inference/
│   ├── models/
│   ├── training/
│   └── main.py
│
├── public/
├── README.md
└── package.json
```

---

# 🚀 How It Works

1. User logs in using Firebase Authentication.
2. User submits an email or URL for analysis.
3. The system validates and preprocesses the input.
4. Features are extracted from the content.
5. Rule-Based Detection performs security checks.
6. Machine Learning predicts phishing probability.
7. Google Gemini AI analyzes the context.
8. Results are combined into a hybrid risk assessment.
9. Final analysis is displayed to the user.
10. Scan history and feedback are stored in Firestore.
11. User feedback can be used to retrain the ML model.

---

# 🧠 Machine Learning

The ML engine uses:

- TF-IDF Vectorizer
- Logistic Regression Classifier
- Feedback-based Retraining Pipeline
- Model Versioning
- Performance Metrics

---

# 🤖 Artificial Intelligence

Google Gemini API provides:

- Context-aware phishing analysis
- Threat explanation
- Risk reasoning
- Security recommendations

---

# 🔥 Firebase Services

- Firebase Authentication
- Cloud Firestore
- User Profiles
- Scan History
- Feedback Collection
- User Settings

---

# ⚙️ Installation

## Clone Repository

```bash
git clone https://github.com/Rudra-Patel-CS/Karna_Kavach.git
cd Karna_Kavach
```

## Install Frontend Dependencies

```bash
npm install
```

## Configure Environment Variables

Create a `.env.local` file and add the required Firebase and Gemini API credentials.

Example:

```env
VITE_FIREBASE_API_KEY=YOUR_API_KEY
VITE_FIREBASE_AUTH_DOMAIN=YOUR_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID=YOUR_PROJECT_ID
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

## Run Frontend

```bash
npm run setup:python
npm run dev
```

Set `NODE_ENV=development` in `.env.local` for local development. `GEMINI_API_KEY`
is server-only: never prefix it with `VITE_`. Copy all Firebase values from
`.env.example`, and use `(default)` unless you created a named Firestore database.

## Vercel deployment and persistent training

The Vite frontend alone cannot serve the original Express API. `vercel.json` now
routes `/api/*` to `api/index.py`, a Python function using the existing parser,
URL rules and ML engine. The first ML request initializes a model from the bundled
dataset when no model artifacts are present. No pickle files need to be committed.
Set the Firebase variables and `GEMINI_API_KEY` in Vercel, then redeploy.

Vercel supports email parsing, URL analysis, ML inference, Gemini image/text
analysis and hybrid analysis. Firebase handles authentication, scan history,
settings and user feedback. Backend failures are shown as errors rather than
invented successful scans. Hybrid scans explicitly identify when AI is unavailable.

Shared model retraining requires persistent storage. The included `render.yaml`
prepares a Docker web service with a **paid Starter plan and a 1 GB disk**; creating
this service incurs Render charges. No service is created by building this repo.

1. Push these changes to your repository and create a Render Blueprint from it.
2. Review Render's plan and disk charges before approving the Blueprint.
3. Fill in its Firebase and Gemini environment variables. Keep `KARNA_DATA_DIR`
   set to `/var/data/karna`. Startup initializes the dataset and trains a model
   only if the persisted model files are missing.
4. Check `https://YOUR-SERVICE.onrender.com/api/status` and `/api/ml-status`.
5. Set `API_BACKEND_URL=https://YOUR-SERVICE.onrender.com` in Vercel's production
   environment and redeploy. All API requests then use the persistent service.
6. Add `karna-kavach.vercel.app` (and the Render hostname if used directly) to
   Firebase Authentication's authorized domains. Enable Email/Password, Google
   and GitHub providers as needed; GitHub also requires its OAuth configuration.
7. Deploy `firestore.rules` and `firestore.indexes.json` to your Firebase project.

The backend training CSV and Firebase user feedback are separate datasets. Export
Firebase feedback before including it in a supervised training run; feedback saved
through the persistent backend's ML feedback API is included automatically. The
auto-retrain setting currently signals when training is recommended; it does not
run a background scheduler.

To run the full persistent backend locally with Docker:

```bash
docker build -t karna-kavach .
docker run --rm -p 3000:3000 --env-file .env.local -e NODE_ENV=production -e KARNA_DATA_DIR=/var/data/karna -v karna-data:/var/data/karna karna-kavach
```

Validation: `npm run lint`, `npm run build`, and
`python -m unittest discover -s tests -v`.

---

# 🐍 Python Backend

Go to the backend directory:

```bash
cd karnakavach_backend
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Run the backend:

```bash
python main.py
```

---

# 📊 Main Modules

- Authentication
- Dashboard
- Email Analyzer
- URL Analyzer
- AI Engine
- Machine Learning Engine
- History
- Feedback
- Settings
- Retraining Pipeline

---

# 🎯 Future Scope

- Browser Extension
- Gmail Add-on
- Outlook Plugin
- Threat Intelligence APIs
- VirusTotal Integration
- Google Safe Browsing
- Real-Time Email Monitoring

---

# 👨‍💻 Author

**Rudra Patel**

Computer Science Engineering Student

GitHub:
https://github.com/Rudra-Patel-CS

---

# 📜 License

This project is developed for educational and academic purposes.
