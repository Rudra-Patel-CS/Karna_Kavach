import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Check, Compass, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export interface TourStep {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  bullets?: string[];
  /** Elements to spotlight, in priority order. The first visible one wins. */
  selectors?: string[];
  /** Navigate to this top-level tab before measuring. */
  tab?: string;
  /** Click this element after navigation (used for Settings sub-tabs). */
  click?: string;
  /** Render the card in the middle of the screen with no spotlight. */
  center?: boolean;
}

interface ProductTourProps {
  open: boolean;
  currentTab: string;
  onNavigate: (tab: string) => void;
  onClose: () => void;
}

const STEPS: TourStep[] = [
  {
    id: "welcome",
    eyebrow: "Guided tour · welcome",
    title: "You're cleared for the desk.",
    body:
      "This tour opens automatically and walks every room of KarnaKavach: the dashboard, analyzer, scan history, intelligence reports and the machine-learning operations center. Each stop highlights one control and explains what it does.",
    bullets: [
      "Move with Next / Back, or the left and right arrow keys.",
      "Skip any time with the Skip button or the Escape key.",
      "The tour never edits or deletes anything — it only points.",
    ],
    center: true,
  },
  {
    id: "nav",
    eyebrow: "Guided tour · 01 · Navigation",
    title: "Five rooms, one investigation.",
    body:
      "The rail is the map. Every numbered item is a workspace, and the active room glows amber with a live dot. The same map is available as a drawer on mobile.",
    bullets: [
      "Dashboard — posture, recent verdicts and the self-learning card",
      "Analyzer — email, raw headers, files and screenshots",
      "Scan history — search, filter, compare and export the audit trail",
      "Intelligence — the full evidence dossier for one scan",
      "Settings — appearance, AI engine, model stats, ML Center and dataset tools",
    ],
    selectors: ["#desktop-sidebar", "#tour-mobile-nav"],
  },
  {
    id: "hero",
    eyebrow: "Guided tour · 02 · Shift briefing",
    title: "Your shift starts here.",
    body:
      "This card is the daily briefing. It greets the operator, reports how many high-risk messages were stopped, and surfaces the three numbers that matter: scans run, threats stopped and average confidence.",
    bullets: [
      "Metrics are computed from the real scan history, not placeholders.",
      "The model line tells you which version is live right now.",
      "Run a new scan is the one action the desk is built around.",
    ],
    selectors: ["#tour-hero"],
  },
  {
    id: "scan",
    eyebrow: "Guided tour · 03 · New scan",
    title: "One button. Three engines.",
    body:
      "A scan accepts a structured email, raw headers, a URL or screenshots. The rule engine, the self-learning ML classifier and Gemini each score the message, then a weighted fusion produces the final verdict.",
    bullets: [
      "Rule engine contributes 25% of the hybrid score",
      "The ML model contributes 35%",
      "Gemini context analysis contributes the final 40%",
    ],
    selectors: ["#tour-scan-action", "#tour-hero"],
  },
  {
    id: "reports",
    eyebrow: "Guided tour · 04 · Live reports",
    title: "Nothing gets forgotten.",
    body:
      "Every finished scan lands here first. Each row shows the sender, the subject, the engine that produced the verdict and a confidence band. Click a row to open the full intelligence report.",
    bullets: [
      "The count in the corner is the number of loaded reports.",
      "High-risk rows are coloured red, medium amber, safe mint.",
      "The search box filters the list without deleting anything.",
    ],
    selectors: ["#bento-scan-list"],
  },
  {
    id: "risk",
    eyebrow: "Guided tour · 05 · Risk spectrum",
    title: "Read the room at a glance.",
    body:
      "This percentage is the average risk score across your scan history. It turns mint when traffic is calm, amber when it is suspicious and red when the desk is under sustained pressure.",
    bullets: [
      "Below 35% is safe territory",
      "35–69% means suspicious traffic is rising",
      "70% and above means phishing is dominating the queue",
    ],
    selectors: ["#bento-accuracy"],
  },
  {
    id: "volume",
    eyebrow: "Guided tour · 06 · Scan volume",
    title: "See your workload over time.",
    body:
      "The volume card breaks the same history into today, the last seven days and the last thirty days. It is the quickest way to spot a burst of new mail or a quiet weekend.",
    bullets: [
      "Bars scale against your total scan count",
      "Today resets at local midnight",
      "The footer confirms live telemetry is being tracked",
    ],
    selectors: ["#bento-sysmon"],
  },
  {
    id: "feedback",
    eyebrow: "Guided tour · 07 · Learning signal",
    title: "No feedback prompts required.",
    body:
      "KarnaKavach never asks you to confirm a verdict before moving on. Every scan is still saved to your history, and this card surfaces historical agreement data when it exists. Training now comes from confident predictions and any dataset you upload in Settings.",
    bullets: [
      "Scans are stored automatically — no labelling step",
      "Confident predictions become candidate training samples",
      "Uploaded datasets and corrections outrank automatic labels",
      "The card stays empty until there is data worth reporting",
    ],
    selectors: ["#bento-feedback", "#tour-self-learning"],
  },
  {
    id: "learning",
    eyebrow: "Guided tour · 08 · Self-learning",
    title: "The model trains while you work.",
    body:
      "This is the heart of KarnaKavach. Every confident prediction is captured as a candidate training sample, checked against the rule engine, and folded into the next model version automatically. You do not have to submit feedback for the model to improve.",
    bullets: [
      "Only predictions above the confidence gate are eligible",
      "Hybrid predictions must agree with the rule engine",
      "Automatic samples are capped so human data always leads",
      "Admin corrections trigger a retrain and override auto-labels",
      "The card shows version, accuracy, corpus size and the next batch",
    ],
    selectors: ["#tour-self-learning"],
  },
  {
    id: "uplink",
    eyebrow: "Guided tour · 09 · Uplink",
    title: "Know the state of the system.",
    body:
      "The top bar carries the live uplink indicator, the operator profile and the tour restart control. If the AI uplink is unavailable, scans still run in ML-only mode and the interface says so instead of faking a result.",
    bullets: [
      "AI uplink armed means the Gemini backend answered",
      "ML-only mode keeps local detection available",
      "The compass button replays this tour at any time",
    ],
    selectors: ["#top-bar"],
  },
  {
    id: "analyzer-engine",
    eyebrow: "Guided tour · 10 · Analyzer · Engine",
    title: "Choose the brain for this scan.",
    body:
      "The Analyzer lets you pick the detection strategy per scan. Hybrid fuses all three engines, AI uses Gemini context analysis, and ML stays fully local with the self-learning classifier.",
    bullets: [
      "Hybrid — best overall signal, requires the AI uplink",
      "AI — strongest for intent, tone and social-engineering context",
      "ML — fastest and private, works without an internet call",
    ],
    selectors: ["#tour-analyzer-engine"],
    tab: "analyzer",
  },
  {
    id: "analyzer-input",
    eyebrow: "Guided tour · 11 · Analyzer · Source data",
    title: "Feed it the evidence.",
    body:
      "Structured mode asks for the sender, an optional reply-to, the subject and the body. Paste Raw mode accepts an entire email source block, including headers, so the parser can extract the metadata for you.",
    bullets: [
      "Sender and reply-to mismatch is one of the strongest spoof signals",
      "Raw mode is best when you have the original .eml text",
      "The parser highlights the fields it extracted with confidence scores",
    ],
    selectors: ["#tour-analyzer-input"],
    tab: "analyzer",
  },
  {
    id: "analyzer-ingest",
    eyebrow: "Guided tour · 12 · Analyzer · Ingest",
    title: "Drop in files and screenshots.",
    body:
      "Drag an .eml, .msg, .txt, .json or an image onto the ingest panel. Screenshots are sent to Gemini's vision model, so you can analyze a message that only exists as a picture.",
    bullets: [
      "EML and MSG files are parsed into structured fields automatically",
      "Multiple screenshots can be attached to one scan",
      "Everything stays local unless you choose an AI-assisted engine",
    ],
    selectors: ["#tour-analyzer-ingest"],
    tab: "analyzer",
  },
  {
    id: "analyzer-run",
    eyebrow: "Guided tour · 13 · Analyzer · Launch",
    title: "Launch the cognitive scan.",
    body:
      "One button runs the full pipeline: local rules, the ML classifier, URL analysis and — when available — Gemini context analysis. The verdict is saved to your scan history and fed to the self-learning loop.",
    bullets: [
      "The button locks while a scan is in flight",
      "Errors are surfaced in plain language, never hidden",
      "Every completed scan becomes a training candidate",
    ],
    selectors: ["#tour-analyzer-run"],
    tab: "analyzer",
  },
  {
    id: "analyzer-result",
    eyebrow: "Guided tour · 14 · Analyzer · Verdict",
    title: "The verdict explains itself.",
    body:
      "Results appear in the right-hand panel. You get a risk score, the risk level, the contributing signals from each engine and the extracted URL analysis. Nothing is a black box.",
    bullets: [
      "The score donut turns red at 70 and above",
      "Rule triggers list the exact phrases and domain traits found",
      "ML reasons translate model features into readable evidence",
      "URL analysis grades every embedded link separately",
    ],
    selectors: ["#tour-analyzer-result"],
    tab: "analyzer",
  },
  {
    id: "history-search",
    eyebrow: "Guided tour · 15 · History · Search",
    title: "Find any past scan in seconds.",
    body:
      "The audit trail is fully searchable. Filter by risk level, expand the advanced filters for date range and engine, then export the filtered set to CSV for reporting.",
    bullets: [
      "Search matches sender domains, addresses and subjects",
      "Risk filters: ALL, HIGH, MEDIUM and LOW",
      "Advanced filters cover date windows and the engine used",
    ],
    selectors: ["#tour-history-search"],
    tab: "history",
  },
  {
    id: "history-list",
    eyebrow: "Guided tour · 16 · History · Audit trail",
    title: "Every verdict keeps its receipts.",
    body:
      "Each row is a complete scan record: score, severity, sender, subject, summary, engine and timestamp. Open one for the full dossier, select two to compare, re-run it, or delete it.",
    bullets: [
      "Compare mode lines up two scans side by side",
      "Re-analyze sends an old message through a fresh engine run",
      "Delete removes a single record; Clear All wipes the history",
    ],
    selectors: ["#tour-history-list"],
    tab: "history",
  },
  {
    id: "intel-verdict",
    eyebrow: "Guided tour · 17 · Intelligence · Verdict",
    title: "One scan, fully unpacked.",
    body:
      "The Intelligence room turns a single scan into an investigation. The gauge shows the final risk score, the severity band and a sender-trust estimate. If no report is open yet, open one from the dashboard or history first.",
    bullets: [
      "Risk score is the fused hybrid score, 0–100",
      "Severity maps to HIGH, MEDIUM or LOW",
      "Sender trust is the inverse of the risk score",
    ],
    selectors: ["#tour-intel-verdict", "#tour-intel-empty"],
    tab: "intelligence",
  },
  {
    id: "intel-breakdown",
    eyebrow: "Guided tour · 18 · Intelligence · Why",
    title: "The reasoning, in plain language.",
    body:
      "This panel explains why the message was flagged, lists the recommended remediation steps, and shows the engine confidence and the exact timestamp of the analysis.",
    bullets: [
      "Summary is written for a human responder, not a model",
      "Remediation tells you what to do next",
      "Confidence and timestamp make the report auditable",
    ],
    selectors: ["#tour-intel-breakdown"],
    tab: "intelligence",
  },
  {
    id: "intel-vectors",
    eyebrow: "Guided tour · 19 · Intelligence · Vectors",
    title: "See the shape of the attack.",
    body:
      "The radar chart maps urgency, sender spoofing, URL validity, layout suspicion and keyword pressure. Below it, the URL matrix grades every link, and the header buttons let you preview, export or share the full report.",
    bullets: [
      "Radar spikes show which threat vectors dominate",
      "The URL matrix flags shorteners, lookalikes and suspicious TLDs",
      "Preview renders the PDF; Export downloads it; Share copies a summary",
    ],
    selectors: ["#tour-intel-vectors"],
    tab: "intelligence",
  },
  {
    id: "settings-tabs",
    eyebrow: "Guided tour · 20 · Settings · Workspaces",
    title: "Three settings rooms.",
    body:
      "Settings is split into General Config, ML Center and Dataset Manager. General handles the interface and AI engine, ML Center owns retraining, and Dataset Manager sanitizes the feedback corpus.",
    bullets: [
      "General Config — theme, language, AI provider, sensitivity, exports",
      "ML Center — model stats, retraining, auto-retrain threshold, versions",
      "Dataset Manager — validation, duplicate removal and CSV export",
    ],
    selectors: ["#tour-settings-tabs"],
    tab: "settings",
    click: "#settings-tab-general",
  },
  {
    id: "settings-save",
    eyebrow: "Guided tour · 21 · Settings · Apply",
    title: "Changes are explicit.",
    body:
      "Nothing is saved until you press Apply Configuration. Reset Defaults restores the baseline. The status line tells you whether the configuration is synced with Firestore or stored locally.",
    bullets: [
      "Apply writes to Firestore when a user is signed in",
      "Local storage is used when the cloud is unavailable",
      "Reset Defaults is immediate and reversible with Apply",
    ],
    selectors: ["#tour-settings-save"],
    tab: "settings",
    click: "#settings-tab-general",
  },
  {
    id: "settings-appearance",
    eyebrow: "Guided tour · 22 · Settings · Appearance",
    title: "Make the desk yours.",
    body:
      "Choose the dark field terminal, the light briefing sheet, or follow the operating system. Language is stored with the rest of your configuration.",
    bullets: [
      "Dark is the default field-terminal theme",
      "Light inverts the ink surfaces for bright rooms",
      "System follows the OS preference automatically",
    ],
    selectors: ["#tour-settings-appearance"],
    tab: "settings",
    click: "#settings-tab-general",
  },
  {
    id: "settings-engine",
    eyebrow: "Guided tour · 23 · Settings · AI engine",
    title: "Tune the context analyst.",
    body:
      "Pick the Gemini model and the detection sensitivity. Higher sensitivity catches more borderline mail at the cost of more false positives; lower sensitivity keeps the queue quiet.",
    bullets: [
      "The Gemini model is used for AI and hybrid scans",
      "Sensitivity shifts the threshold used by the fusion layer",
      "The choice applies to new scans immediately",
    ],
    selectors: ["#tour-settings-engine"],
    tab: "settings",
    click: "#settings-tab-general",
  },
  {
    id: "settings-ml",
    eyebrow: "Guided tour · 24 · Settings · Model stats",
    title: "The scorecard behind the verdict.",
    body:
      "These are the live metrics of the active model: version, training date, corpus size, accuracy, precision, recall and F1. They come from the same artifacts the prediction pipeline uses.",
    bullets: [
      "Accuracy is overall correctness on the held-out split",
      "Precision is how often a phishing flag is truly phishing",
      "Recall is how much real phishing the model catches",
      "F1 balances precision and recall",
    ],
    selectors: ["#tour-settings-ml"],
    tab: "settings",
    click: "#settings-tab-general",
  },
  {
    id: "ml-upload",
    eyebrow: "Guided tour · 25 · Settings · Upload dataset",
    title: "Train on your own corpus.",
    body:
      "Upload a single CSV or a ZIP containing multiple CSV files. Every CSV is read, its columns are normalised to sender, subject, body and label, duplicates are removed, and the survivors are merged into one clean training file. Nothing is trained until you press Retrain Model.",
    bullets: [
      "CSV and multi-CSV ZIP are both supported",
      "Required columns: label plus body or subject",
      "Choose Merge with the built-in corpus or Replace it",
      "The result card shows rows, phishing/legitimate split and duplicates removed",
    ],
    selectors: ["#tour-mlcenter-upload", "#tour-settings-mlcenter"],
    tab: "settings",
    click: "#settings-tab-ml",
  },
  {
    id: "ml-center",
    eyebrow: "Guided tour · 26 · Settings · Retrain",
    title: "Retrain on your terms.",
    body:
      "Retrain Model sits directly below the upload panel. It merges the selected dataset with the original corpus, removes duplicates and trains a new version. Auto-Retrain can fire when feedback reaches a threshold, and version history keeps every model.",
    bullets: [
      "Uses your uploaded dataset when one is present",
      "Manual retrain is safe to run while scans continue",
      "Auto-retrain thresholds: off, 50, 100 or 500 feedback samples",
      "Export the feedback dataset as a CSV at any time",
      "Version history shows what changed and when",
    ],
    selectors: ["#tour-mlcenter-retrain", "#tour-settings-mlcenter"],
    tab: "settings",
    click: "#settings-tab-ml",
  },
  {
    id: "dataset",
    eyebrow: "Guided tour · 27 · Settings · Dataset",
    title: "Clean data in, better model out.",
    body:
      "The Dataset Manager compiles raw feedback, validates every record, removes duplicates and shows the surviving corpus. Export it as a ready-to-train CSV whenever you need a snapshot.",
    bullets: [
      "Validity checks reject malformed labels and empty messages",
      "Duplicate removal keeps the corpus honest",
      "Stats show totals, unique senders and the latest record",
      "Export produces a clean, training-ready CSV",
    ],
    selectors: ["#tour-dataset-header", "#tour-settings-dataset"],
    tab: "settings",
    click: "#settings-tab-dataset",
  },
  {
    id: "finish",
    eyebrow: "Guided tour · complete",
    title: "That's the whole desk.",
    body:
      "Start with a scan. The verdict will explain itself, the model will learn from the traffic, and the history will keep the receipts. Replay this tour any time from the sidebar or the compass in the top bar.",
    bullets: [
      "Press Finish to close the tour",
      "Replay from the sidebar or the top bar",
      "Every page is one click away in the rail",
    ],
    tab: "dashboard",
    center: true,
  },
];

const CARD_WIDTH = 400;

function findVisible(selectors?: string[]): HTMLElement | null {
  if (!selectors) return null;
  for (const selector of selectors) {
    const el = document.querySelector(selector) as HTMLElement | null;
    if (!el) continue;
    const box = el.getBoundingClientRect();
    if (box.width > 0 && box.height > 0) return el;
  }
  return null;
}

export default function ProductTour({ open, currentTab, onNavigate, onClose }: ProductTourProps) {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [ready, setReady] = useState(false);
  const timers = useRef<number[]>([]);
  const step = STEPS[index];
  const last = index === STEPS.length - 1;

  const clearTimers = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);

  const measure = useCallback((target?: HTMLElement | null) => {
    const el = target ?? findVisible(step.selectors);
    if (!el) {
      setRect(null);
      setReady(true);
      return;
    }
    const box = el.getBoundingClientRect();
    const pad = 8;
    setRect(
      new DOMRect(box.left - pad, box.top - pad, box.width + pad * 2, box.height + pad * 2)
    );
    setReady(true);
  }, [step.selectors]);

  // Restart from the welcome step whenever the tour is opened.
  useEffect(() => {
    if (!open) return;
    setIndex(0);
    setRect(null);
    setReady(false);
  }, [open]);

  // Navigate, click the requested sub-tab, then measure the spotlight.
  useEffect(() => {
    if (!open) return;

    clearTimers();
    setReady(false);

    // Wait for the requested top-level tab to render before measuring.
    if (step.tab && currentTab !== step.tab) {
      setRect(null);
      onNavigate(step.tab);
      return;
    }

    const clickTarget = () => {
      if (!step.click) return;
      const el = document.querySelector(step.click) as HTMLElement | null;
      el?.click();
    };

    // Click immediately and once after paint (safe: tab clicks are idempotent).
    clickTarget();
    timers.current.push(window.setTimeout(clickTarget, 60));

    const refresh = () => {
      const target = findVisible(step.selectors);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
      }
      measure(target);
    };

    refresh();
    [120, 300, 600, 900].forEach((delay) => {
      timers.current.push(window.setTimeout(refresh, delay));
    });

    const onResize = () => measure(findVisible(step.selectors));
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);

    return () => {
      clearTimers();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
  }, [open, index, step, currentTab, measure, onNavigate, clearTimers]);

  // Lock page scrolling while the tour is active.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  // Keyboard: arrows move, Escape skips.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setIndex((value) => Math.min(value + 1, STEPS.length - 1));
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        setIndex((value) => Math.max(value - 1, 0));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const cardStyle = useMemo<CSSProperties>(() => {
    if (!rect) {
      return {
        left: "50%",
        top: "50%",
        width: `min(${CARD_WIDTH}px, calc(100vw - 32px))`,
        maxHeight: "calc(100dvh - 24px)",
        transform: "translate(-50%, -50%)",
      };
    }
    const margin = 16;
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const width = Math.min(CARD_WIDTH, viewportW - margin * 2);

    let left: number;
    let top: number;

    if (rect.right + width + 28 < viewportW) {
      left = rect.right + 20;
      top = rect.top;
    } else if (rect.left - width - 28 > 0) {
      left = rect.left - width - 20;
      top = rect.top;
    } else {
      left = Math.min(Math.max(rect.left, margin), viewportW - width - margin);
      top = rect.bottom + 16;
      if (top > viewportH - 300) top = Math.max(margin, rect.top - 320);
    }

    top = Math.min(Math.max(top, margin), Math.max(margin, viewportH - 340));
    return { left, top, width, maxHeight: "calc(100dvh - 24px)" };
  }, [rect]);

  const progress = ((index + 1) / STEPS.length) * 100;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="product-tour"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[110]"
          role="dialog"
          aria-modal="true"
          aria-label="KarnaKavach guided tour"
        >
          {/* Click-away shield: the tour only closes through its own controls. */}
          <div
            className={`absolute inset-0 ${rect ? "" : "bg-[#04070a]/80 backdrop-blur-[2px]"}`}
            onClick={() => {}}
          />

          {ready && rect && (
            <div
              className="tour-spot"
              style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
            >
              <span className="tour-pulse" />
            </div>
          )}

          <motion.div
            key={step.id}
            initial={{ opacity: 0, y: 10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.2, 0.7, 0.2, 1] }}
            className="fixed z-[130] overflow-hidden rounded-xl border border-signal/35 bg-[#0b1013] shadow-[0_40px_120px_-40px_rgba(0,0,0,0.95)]"
            style={cardStyle}
          >
            <div className="flex items-center justify-between border-b border-outline-variant/70 px-5 py-3.5">
              <div className="flex min-w-0 items-center gap-2">
                <Compass className="h-3.5 w-3.5 shrink-0 text-signal" />
                <span className="truncate font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-signal">
                  {step.eyebrow}
                </span>
              </div>
              <button
                onClick={onClose}
                className="grid h-6 w-6 shrink-0 place-items-center rounded text-[#8d9a96] transition-colors hover:bg-white/5 hover:text-[#eef2ef]"
                aria-label="Skip tour"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="max-h-[52vh] overflow-y-auto px-5 py-5">
              <h2 className="display-serif text-[26px] leading-[1.1] text-[#eef2ef]">{step.title}</h2>
              <p className="mt-3 text-[12.5px] leading-relaxed text-[#a7b3af]">{step.body}</p>

              {step.bullets && (
                <ul className="mt-4 space-y-1.5 rounded-lg border border-white/10 bg-white/[0.02] p-3">
                  {step.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2 text-[11px] leading-relaxed text-[#a7b3af]">
                      <Check className="mt-[1px] h-3 w-3 shrink-0 text-mint" />
                      {bullet}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-outline-variant/70 px-5 py-3.5">
              <div className="flex min-w-0 flex-1 items-center gap-2.5 pr-1">
                <div className="h-1 min-w-[40px] flex-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-signal transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <span className="shrink-0 font-mono text-[9px] uppercase tracking-[0.14em] text-outline">
                  {index + 1}/{STEPS.length}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {index > 0 && (
                  <button onClick={() => setIndex(index - 1)} className="btn-outline !px-3 !py-2 !text-[9px]">
                    <ArrowLeft className="h-3 w-3" /> Back
                  </button>
                )}
                {last ? (
                  <button onClick={onClose} className="btn-signal !px-3.5 !py-2 !text-[9px]">
                    Finish <Check className="h-3 w-3" />
                  </button>
                ) : (
                  <button
                    onClick={() => setIndex(index + 1)}
                    className="btn-signal !px-3.5 !py-2 !text-[9px]"
                  >
                    Next <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 bg-white/[0.015] px-5 py-2">
              <button
                onClick={onClose}
                className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#8d9a96] transition-colors hover:text-[#eef2ef]"
              >
                Skip tour
              </button>
              <span className="hidden font-mono text-[9px] uppercase tracking-[0.16em] text-[#8d9a96] sm:block">
                ← → move · esc skip
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
