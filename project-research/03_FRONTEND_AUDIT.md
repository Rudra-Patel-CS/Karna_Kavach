# 03 — FRONTEND AUDIT
## KarnaKavach — Complete Frontend Implementation Analysis

---

## 1. Framework and Language

| Attribute | Value |
|---|---|
| Framework | React 19.0.1 |
| Language | TypeScript ~5.8.2 |
| Build Tool | Vite 6.2.3 |
| CSS | Tailwind CSS v4 + custom CSS variables |
| Animation | Motion (Framer Motion) 12.23.24 |
| Icons | Lucide React 0.546.0 |
| Charts | Recharts 3.8.1 |
| Entry point | src/main.tsx |
| Root component | src/App.tsx |

---

## 2. Application Bootstrap

**File:** `src/main.tsx`  
**Process:** Standard React 19 entry — `createRoot(document.getElementById('root')).render(<App />)`  
**HTML template:** `index.html` with a `<div id="root">` container  
**Vite config:** `vite.config.ts` — uses `@vitejs/plugin-react` and `@tailwindcss/vite`

---

## 3. Routing and Navigation

The application uses **client-side tab-based navigation** (NOT React Router). Navigation state is managed in `App.tsx` via `currentTab` string state.

**Tabs:**
- `dashboard` — DashboardView
- `analyzer` — AnalyzerView
- `history` — HistoryView
- `intelligence` — IntelligenceView
- `settings` — SettingsView

**Navigation:** Sidebar.tsx renders navigation links that call `setCurrentTab()`.  
**URL:** The URL does NOT change between tabs (single-page, no routing library).  
**Tab transitions:** Wrapped in `AnimatePresence` + `motion.div` with `{opacity, y}` animation (0.35s duration).

---

## 4. Application State Machine (App.tsx)

```
viewState: "splash" | "auth" | "app"
targetState: "auth" | "app"

[START] -> splash
     |
     | SplashView onComplete -> isSplashDone=true
     |
     v
[auth OR app] (determined by onAuthStateChanged / isDummy check)
     |
     | handleAuthSuccess -> viewState="app"
     | handleLogout -> viewState="auth"
```

**Global state managed in App.tsx:**
- `user`: authenticated user object (Firebase or simulated)
- `scans`: array of Scan objects (synced from Firestore or localStorage)
- `currentTab`: active view
- `hasApiKey`: boolean (from /api/status response)
- `selectedScan`: currently selected scan for Intelligence view
- `sidebarOpen`: mobile sidebar visibility

---

## 5. Component Inventory

### 5.1 SplashView.tsx (1.6KB)
**Purpose:** Animated branded splash screen  
**Props:** `{ onComplete: () => void }`  
**Behavior:** Renders logo/brand animation, then fires `onComplete` callback after duration  
**Implementation Status:** IMPLEMENTED AND VERIFIED

### 5.2 AuthView.tsx (18.5KB)
**Purpose:** Login and registration screen  
**Features:**
- Toggle between "Sign In" and "Register" modes
- Email + password form
- Google sign-in button (`loginWithGoogle()`)
- GitHub sign-in button (`loginWithGithub()`)
- Validation: email format, password length
- Error message display
- Loading states during async operations
**Calls:** `loginWithEmail()`, `registerWithEmail()`, `loginWithGoogle()`, `loginWithGithub()` from firebase.ts  
**On success:** calls `onAuthSuccess(user)` prop -> App.tsx sets user state

### 5.3 Sidebar.tsx (3.7KB)
**Purpose:** Left navigation drawer  
**Props:** `{ currentTab, setCurrentTab, user, onLogout }`  
**Content:**
- KarnaKavach brand logo
- Navigation items: Dashboard, Analyzer, History, Intelligence, Settings
- Active tab highlighting
- User avatar + display name
- Logout button

### 5.4 DashboardView.tsx (43.9KB)
**Purpose:** Analytics dashboard showing scan statistics  
**Props:** `{ scans, onSelectScan, onInitiateScanMail, userId }`  
**Content:**
- Stats cards: Total Scans, Threats Detected, High Risk count, Avg Confidence
- Risk distribution chart (Recharts)
- Recent scans list with risk level badges
- Quick-start button to navigate to analyzer
- Possibly: threat timeline, daily scan chart  
**Data source:** Derived entirely from the `scans` prop (no additional API calls)

### 5.5 AnalyzerView.tsx (76KB — largest component)
**Purpose:** Main email/URL analysis interface  
**Props:** `{ onScanComplete, onRequestOpenSettings, userId }`  
**Features (verified by API routes called):**
- Manual input form: sender, subject, body fields
- Raw email paste mode (calls /api/parse_email)
- Image upload (base64 conversion)
- Engine selector: AI Only | ML Only | Hybrid
- URL analyzer tab (standalone URL input -> /api/analyze-url)
- Sensitivity selector (Low/Medium/High)
- Language selector
- Submit -> calls appropriate API endpoint
- Loading/progress state during analysis
- Result display (risk score, level, summary, threatVectors, urlAnalysis)
- MLFeedbackPanel embedded in results
- Re-analysis trigger

> NOTE: Full component not read due to size (76KB). Feature list is partially inferred from API routes and App.tsx integration.

### 5.6 HistoryView.tsx (37.1KB)
**Purpose:** List view of all past scans  
**Props:** `{ scans, onSelectScan, onClearHistory, onDeleteScan, onReAnalyze }`  
**Features:**
- Scan list sorted by date (newest first)
- Risk level color coding
- Click scan -> navigates to IntelligenceView
- Delete individual scan
- Re-analyze with engine selector
- Clear all history button
- Search/filter capability (likely)

### 5.7 IntelligenceView.tsx (55.5KB)
**Purpose:** Detailed forensic report for a single scan  
**Props:** `{ scan: Scan | null, user }`  
**Content:**
- Risk score gauge/dial
- Risk level badge (HIGH/MEDIUM/LOW)
- AI analysis summary
- Threat vectors table (title, description, badge, type, source)
- Score breakdown (Rule/ML/AI weights) — shown if scan.scoreBreakdown exists
- Email intelligence table (domain trust, urgency, URLs, attachments)
- URL analysis cards (per-URL risk score, reasons)
- ML vs AI comparison section (agreement/disagreement reason)
- Recommendations list
- Threat category badge
- FeedbackPanel embedded

> NOTE: Full component not read due to size (55.5KB). Content inferred from Scan type definition and App.tsx integration.

### 5.8 FeedbackPanel.tsx (10.5KB)
**Purpose:** Firestore-based feedback submission (thumbs up / thumbs down)  
**Features:**
- User agrees/disagrees with detection
- Submits FeedbackRecord to /feedback Firestore collection
- Shows submission confirmation
**Evidence:** `src/services/feedbackService.ts`

### 5.9 MLFeedbackPanel.tsx (10.6KB)
**Purpose:** CSV-based ML feedback (specific to ML model predictions)  
**Features:**
- Show ML prediction result to user
- Allow user to correct the label (thumbs up = correct, thumbs down = wrong + select correct label)
- Calls POST /api/ml-feedback -> feedback_cli.py -> feedback_dataset.csv
**Evidence:** `server.ts` L415-L470

### 5.10 MLCenter.tsx (24.1KB)
**Purpose:** ML model management dashboard  
**Features:**
- Display current model version, training date, dataset size, metrics
- Show feedback stats (total, correct, corrections)
- Trigger model retraining (SSE streaming progress)
- Show training progress logs in real time
- Display post-training metrics
- Auto-retrain threshold setting
**API calls:** GET /api/ml-status, POST /api/ml-retrain (SSE), POST /api/ml-settings

### 5.11 DatasetManager.tsx (34.2KB)
**Purpose:** Dataset inspection and management  
**Features:**
- Show original dataset stats
- Show feedback dataset stats
- Build merged dataset
- Show data quality score
- Trigger full retrain pipeline
**API calls:** GET /api/dataset-stats, POST /api/retrain-pipeline (SSE), GET /api/training-metrics

### 5.12 SettingsView.tsx (24.3KB)
**Purpose:** User preference management  
**Features:**
- Theme selector (Dark/Light/System)
- Sensitivity mode selector
- Language selector for AI responses
- Save history toggle
- Notifications toggle
- API key status display
- Possibly: account info, logout

---

## 6. Services Layer

### src/services/feedbackService.ts (8.2KB)
**Purpose:** Firestore CRUD for feedback collection  
**Functions:**
- `submitFeedback(feedbackData)` — writes to /feedback/{uuid}
- `getUserFeedback(userId)` — queries feedback where userId == uid
- `getFeedbackStats(userId)` — aggregates total/correct/incorrect/estimatedAccuracy

### src/services/feedbackExportService.ts (3.1KB)
**Purpose:** Export feedback data as CSV from Firestore feedback collection  
**Output:** CSV file downloaded by browser

### src/services/mlService.ts (2.5KB)
**Purpose:** HTTP calls to ML API endpoints  
**Functions:** Wraps GET /api/ml-status, POST /api/ml-retrain, POST /api/ml-settings calls

### src/services/modelVersionService.ts (5.6KB)
**Purpose:** Firestore CRUD for ml_models collection  
**Functions:** getModelVersions(), addModelVersion(), setActiveVersion()  
**Collection path:** /ml_models/{docId}

### src/services/userProfile.ts (4.9KB)
**Purpose:** Create/update user profile in Firestore users collection  
**Function:** `createOrUpdateUserProfile(firebaseUser)` — called on every login  
**Fields:** displayName, email, photoURL, createdAt, lastLoginAt, emailVerified

### src/services/userSettings.ts (5.1KB)
**Purpose:** localStorage-based settings persistence  
**Functions:** loadSettings(), saveSettings(), defaultSettings()

---

## 7. State Management

The application uses **React local state** only (no Redux, Zustand, or Context API).

**Primary state:** Managed in `App.tsx` and passed down as props.  
**Pattern:** Prop drilling from App -> child components.  
**Real-time sync:** Firestore `onSnapshot` listener in App.tsx keeps `scans` state in sync.  
**Settings:** Persisted in localStorage, applied via custom DOM event.

---

## 8. Authentication-Dependent UI

- If `viewState === "auth"`: only AuthView is rendered
- If `viewState === "app"` and `user === null`: should not occur (handled by auth state change)
- All Firestore operations check `isDummy || !db` before executing
- `hasApiKey` prop shown in SettingsView to indicate AI capability

---

## 9. CSS and Design System

**CSS approach:** Tailwind CSS v4 utility classes + custom CSS variables in `index.css`  
**Custom properties (design tokens from index.css):**
- `--color-background`, `--color-surface-container-*`
- `--color-primary-fixed-dim`, `--color-on-surface`
- `--color-outline-variant`
- Font: likely Google Fonts or system fonts (to be verified in index.css/index.html)
**Dark mode:** Default (no data-theme attribute). Light mode triggered by `data-theme="light"` on `<html>`.  
**Animations:** Motion AnimatePresence for view transitions; CSS transitions on hover states.  
**Responsive:** Mobile sidebar (hidden on lg+, slide-over on mobile via AnimatePresence).

---

## 10. User Journey

```
1. User opens the app -> splash screen displays (~2 seconds)
2. Transition to AuthView
3. User registers or signs in (Email/Google/GitHub)
4. Transition to App (Dashboard tab by default)
5. User clicks "New Scan" or selects "Analyzer" tab
6. User selects engine (AI / ML / Hybrid)
7. User enters email details or pastes raw email
8. User clicks "Analyze"
9. Loading state shown while API call processes
10. Result displayed: risk score, level, summary, threat vectors
11. Optional: submit feedback on the prediction
12. Scan saved to history (Firestore or localStorage)
13. User views History tab -> clicks scan -> Intelligence view shows full report
14. User can re-analyze with a different engine
15. ML Center: user views model metrics, submits feedback, triggers retraining
```

---

## 11. Boundary Conditions and Edge Cases

| Condition | Behavior |
|---|---|
| No Firebase config | Offline/Demo mode with localStorage |
| No GEMINI_API_KEY | Simulated AI response (isSimulated: true) |
| Scan history save fails | Fallback to localStorage |
| Empty email fields | "No input provided" 400 error from API |
| Python script not found | 500 error from API with message |
| Large email body (>65536 chars) | Truncated by saveScanToFirestore() |
| HIGH risk scan | Browser push notification (if permission granted) |
| saveHistory=false setting | Scan added to local state but NOT persisted |
