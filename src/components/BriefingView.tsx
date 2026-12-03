import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BrainCircuit,
  FileSearch,
  FileText,
  History,
  Link2,
  Lock,
  LogOut,
  ScanSearch,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Waypoints,
  type LucideIcon,
} from "lucide-react";
import { motion } from "motion/react";
import type { MLStatus } from "../types";

interface BriefingViewProps {
  user: any;
  onEnter: () => void;
  onLogout: () => void;
}

interface Feature {
  id: string;
  index: string;
  title: string;
  kicker: string;
  description: string;
  bullets: string[];
  icon: LucideIcon;
  span: string;
}

const FEATURES: Feature[] = [
  {
    id: "hybrid",
    index: "01",
    title: "Hybrid detection core",
    kicker: "Three engines, one verdict",
    description:
      "Every message is inspected by a deterministic rule engine, a TF-IDF logistic-regression model and Gemini's context analyst. Their scores are fused into a single weighted risk verdict, so a clean-looking email cannot hide behind one weak signal.",
    bullets: [
      "Rule engine · 25% weight · 30+ hard indicators",
      "ML classifier · 35% weight · calibrated probability",
      "Gemini context · 40% weight · semantic reasoning",
    ],
    icon: Waypoints,
    span: "md:col-span-6 lg:col-span-5",
  },
  {
    id: "learning",
    index: "02",
    title: "A model that learns without being asked",
    kicker: "Continuous learning loop",
    description:
      "Feedback forms are optional. Each confident prediction is captured as a pseudo-labelled sample, gated by rule-engine agreement, and folded into the next training cycle automatically. When an administrator does correct a verdict, that human label always outranks the automatic one.",
    bullets: [
      "High-confidence predictions retrain in batches",
      "Agreement gate blocks noisy self-labels",
      "Admin corrections always win · full version history",
    ],
    icon: BrainCircuit,
    span: "md:col-span-6 lg:col-span-7",
  },
  {
    id: "email",
    index: "03",
    title: "Email & header analyzer",
    kicker: "Paste the whole message",
    description:
      "Drop in a full RFC-822 message or just the body. KarnaKavach separates sender identity from display name, checks reply-to mismatches, inspects attachment metadata and extracts every embedded link before scoring.",
    bullets: [
      "Raw header parsing",
      "Sender / reply-to forensics",
      "Attachment inventory",
    ],
    icon: FileSearch,
    span: "md:col-span-4",
  },
  {
    id: "url",
    index: "04",
    title: "URL risk scanner",
    kicker: "Links don't get a free pass",
    description:
      "Shorteners, punycode, homograph domains, raw IP hosts, suspicious TLDs and credential keywords are scored independently. The URL report is folded back into the email verdict with an explicit reason trail.",
    bullets: [
      "Unicode / homograph checks",
      "Suspicious TLD + IP detection",
      "Explainable score, not a black box",
    ],
    icon: Link2,
    span: "md:col-span-4",
  },
  {
    id: "context",
    index: "05",
    title: "Context & intent analysis",
    kicker: "Why it feels wrong",
    description:
      "Gemini reads urgency, authority pressure, brand impersonation and visual spoofing in screenshots. You get a plain-language narrative of the manipulation attempt, not just a number, in the language you choose.",
    bullets: [
      "Nine threat categories",
      "Screenshot / layout spoof detection",
      "English + multilingual output",
    ],
    icon: Sparkles,
    span: "md:col-span-4",
  },
  {
    id: "dossier",
    index: "06",
    title: "Threat dossier",
    kicker: "Evidence you can forward",
    description:
      "Each scan becomes an intelligence report: weighted score breakdown, rule triggers, ML reasons, AI threat vectors and a prioritised response checklist. Export it as a PDF for a security team or a client.",
    bullets: [
      "Score breakdown by engine",
      "Prioritised recommendations",
      "PDF security report",
    ],
    icon: FileText,
    span: "md:col-span-6",
  },
  {
    id: "history",
    index: "07",
    title: "Audit trail & history",
    kicker: "Every verdict, remembered",
    description:
      "Scans are stored per user in Firebase Firestore. Search, filter, re-run with a different engine or delete an entry. Privacy controls let you stop persisting history entirely without losing the analyzer.",
    bullets: [
      "Per-user Firestore records",
      "Re-analyze with AI / ML / hybrid",
      "Search, filter, delete, clear",
    ],
    icon: History,
    span: "md:col-span-6",
  },
  {
    id: "ops",
    index: "08",
    title: "ML operations center",
    kicker: "For the person on duty",
    description:
      "Administrators get the full picture: active model version, accuracy, precision, recall, confusion matrix and the source mix of training data. Trigger a retrain, check dataset quality and download metrics from one place.",
    bullets: [
      "Versioned model snapshots",
      "Dataset health + quality score",
      "Manual and automatic retraining",
    ],
    icon: SlidersHorizontal,
    span: "md:col-span-6",
  },
  {
    id: "privacy",
    index: "09",
    title: "Private by design",
    kicker: "Your inbox stays yours",
    description:
      "Authentication is handled by Firebase (email, Google, GitHub). Scans belong to the signed-in account, and server-side API keys never reach the browser. Nothing is sold, shared or used for advertising.",
    bullets: [
      "Firebase email / Google / GitHub auth",
      "Server-only Gemini key",
      "User-controlled history retention",
    ],
    icon: Lock,
    span: "md:col-span-6",
  },
];

const PIPELINE = [
  { n: "01", title: "Ingest", body: "Raw email, headers or screenshot enters the desk." },
  { n: "02", title: "Extract", body: "Sender identity, URLs, urgency and attachment signals." },
  { n: "03", title: "Score", body: "Rules, ML and AI vote into one weighted verdict." },
  { n: "04", title: "Explain", body: "Reasons, categories and a response checklist are written." },
  { n: "05", title: "Learn", body: "Confident predictions return to the training pool." },
];

export default function BriefingView({ user, onEnter, onLogout }: BriefingViewProps) {
  const [mlStatus, setMlStatus] = useState<MLStatus | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/ml-status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (alive && data) setMlStatus(data);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const auto = mlStatus?.auto_learning;
  const displayName = (user?.displayName || user?.email?.split("@")[0] || "Operator").split(" ")[0];
  const metrics = mlStatus?.metrics;
  const modelFacts = [
    { label: "Active model", value: mlStatus?.version_label || "—" },
    { label: "Accuracy", value: metrics ? `${(metrics.accuracy * 100).toFixed(1)}%` : "training" },
    { label: "Training corpus", value: mlStatus ? (mlStatus.metrics?.dataset_size ?? mlStatus.dataset_size).toLocaleString() : "—" },
    { label: "Auto-learned", value: auto ? auto.usable_samples.toLocaleString() : "0" },
  ];

  return (
    <div className="min-h-screen w-full overflow-x-hidden scroll-smooth text-on-surface">
      {/* ── Top bar ─────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-outline-variant/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between px-5 md:px-8">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-md border border-signal/40 bg-signal/10">
              <ShieldCheck className="h-[18px] w-[18px] text-signal" />
            </div>
            <div className="leading-none">
              <p className="font-display text-[13px] font-extrabold tracking-[0.22em] text-on-surface">
                KARNA<span className="text-signal">_</span>KAVACH
              </p>
              <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.24em] text-on-surface-variant">
                Phishing defence system
              </p>
            </div>
          </div>

          <nav className="hidden items-center gap-7 md:flex">
            <a href="#capabilities" className="eyebrow transition-colors hover:text-signal">Capabilities</a>
            <a href="#pipeline" className="eyebrow transition-colors hover:text-signal">Pipeline</a>
            <a href="#model" className="eyebrow transition-colors hover:text-signal">Model</a>
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden font-mono text-[10px] uppercase tracking-[0.18em] text-on-surface-variant sm:block">
              Briefing sheet 01 / 01
            </span>
            <button
              onClick={onLogout}
              title="Sign out"
              className="grid h-9 w-9 place-items-center rounded-md border border-outline-variant text-on-surface-variant transition-colors hover:border-error/50 hover:text-error"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1320px] px-5 pb-20 md:px-8">
        {/* ── Hero ──────────────────────────────────────────────────────── */}
        <section className="grid gap-12 pb-16 pt-14 lg:grid-cols-12 lg:gap-10 lg:pt-20">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}
            className="lg:col-span-7"
          >
            <div className="mb-7 flex flex-wrap items-center gap-3">
              <span className="chip chip-signal">
                <span className="h-1.5 w-1.5 rounded-full bg-signal animate-blink" />
                Desk online
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-on-surface-variant">
                Good to see you, {displayName}
              </span>
            </div>

            <h1 className="display-serif text-[46px] leading-[0.98] text-on-surface sm:text-[62px] lg:text-[76px]">
              Read the threat
              <br />
              <span className="text-signal">before it reads you.</span>
            </h1>

            <p className="mt-7 max-w-xl text-[15px] leading-relaxed text-on-surface-variant">
              KarnaKavach is a field terminal for phishing defence. It fuses a rule engine, a
              self-learning machine-learning model and Gemini context analysis to tell you what a
              message is trying to do — and why.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <button onClick={onEnter} className="btn-signal group">
                Enter command center
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
              <a href="#capabilities" className="btn-outline">
                Review capabilities
              </a>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-outline-variant/60 pt-5">
              <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-on-surface-variant">
                <ShieldCheck className="h-3.5 w-3.5 text-mint" />
                Firebase authenticated
              </span>
              <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-on-surface-variant">
                <BrainCircuit className="h-3.5 w-3.5 text-signal" />
                Self-learning enabled
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-outline">
                build 2026.12
              </span>
            </div>
          </motion.div>

          {/* Live verdict mock */}
          <motion.div
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.15, ease: [0.2, 0.7, 0.2, 1] }}
            className="lg:col-span-5"
          >
            <div className="relative overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-low/80">
              <div className="scanline" />
              <div className="flex items-center justify-between border-b border-outline-variant/70 px-5 py-4">
                <div className="flex items-center gap-2">
                  <ScanSearch className="h-4 w-4 text-signal" />
                  <span className="eyebrow eyebrow-signal">Live engine stack</span>
                </div>
                <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-outline">
                  sample
                </span>
              </div>

              <div className="space-y-4 px-5 py-5">
                {[
                  { label: "Rule engine", weight: "25%", score: 82, tone: "bg-signal" },
                  { label: "ML model", weight: "35%", score: 96, tone: "bg-mint" },
                  { label: "Gemini context", weight: "40%", score: 74, tone: "bg-on-surface/70" },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="mb-1.5 flex items-baseline justify-between">
                      <span className="text-[12px] font-semibold text-on-surface">{row.label}</span>
                      <span className="font-mono text-[10px] text-on-surface-variant">
                        {row.weight} · <span className="text-on-surface">{row.score}</span>
                      </span>
                    </div>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-surface-container-high">
                      <div className={`h-full ${row.tone}`} style={{ width: `${row.score}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mx-5 rounded-xl border border-error/25 bg-error-container/15 px-4 py-4">
                <div className="flex items-center justify-between">
                  <span className="eyebrow text-error">Credential theft</span>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-error">High risk</span>
                </div>
                <div className="mt-2 flex items-end gap-2">
                  <span className="display-serif text-5xl leading-none text-on-surface">87</span>
                  <span className="mb-1 font-mono text-[10px] uppercase tracking-widest text-on-surface-variant">/ 100</span>
                </div>
                <p className="mt-2 text-[12px] leading-relaxed text-on-surface-variant">
                  Sender impersonates a payment brand from a fresh <span className="font-mono text-[11px] text-error">.tk</span> domain
                  and asks you to re-enter credentials within 24 hours.
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-outline-variant/70 px-5 py-3.5">
                <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-outline">
                  Next retrain in {auto ? Math.max(0, auto.batch_size - auto.pending_samples) : 20} predictions
                </span>
                <span className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-mint">
                  <span className="h-1.5 w-1.5 rounded-full bg-mint animate-blink" /> auto
                </span>
              </div>
            </div>
            <p className="mt-3 text-center font-mono text-[9px] uppercase tracking-[0.2em] text-outline">
              Illustrative scan · not a real message
            </p>
          </motion.div>
        </section>

        {/* ── Capability grid ───────────────────────────────────────────── */}
        <section id="capabilities" className="scroll-mt-24">
          <div className="mb-9 flex flex-col gap-4 border-t border-outline-variant/60 pt-9 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow eyebrow-signal">Capability sheet</p>
              <h2 className="display-serif mt-3 text-4xl text-on-surface md:text-5xl">
                Nine systems. One perimeter.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-on-surface-variant">
              Each square below is a working part of the platform. Together they take a suspicious
              message from raw bytes to an explainable verdict — then teach the model what they saw.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            {FEATURES.map((feature, i) => {
              const Icon = feature.icon;
              return (
                <motion.article
                  key={feature.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 0.5, delay: Math.min(i * 0.04, 0.24) }}
                  className={`tick-card bento-card group ${feature.span}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 place-items-center rounded-md border border-signal/25 bg-signal/8 text-signal">
                        <Icon className="h-[18px] w-[18px]" />
                      </span>
                      <div>
                        <p className="font-mono text-[9px] uppercase tracking-[0.24em] text-outline">
                          {feature.index} · {feature.kicker}
                        </p>
                        <h3 className="display-serif mt-1 text-[23px] leading-tight text-on-surface">
                          {feature.title}
                        </h3>
                      </div>
                    </div>
                    <span className="font-mono text-[9px] tracking-[0.18em] text-outline/70">{feature.index}</span>
                  </div>

                  <p className="mt-4 text-[13px] leading-relaxed text-on-surface-variant">
                    {feature.description}
                  </p>

                  <ul className="mt-4 space-y-1.5 border-t border-outline-variant/50 pt-3">
                    {feature.bullets.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-2 text-[11px] text-on-surface-variant">
                        <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-signal/70" />
                        {bullet}
                      </li>
                    ))}
                  </ul>
                </motion.article>
              );
            })}
          </div>
        </section>

        {/* ── Pipeline ──────────────────────────────────────────────────── */}
        <section id="pipeline" className="mt-20 scroll-mt-24">
          <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow eyebrow-signal">How a scan travels</p>
              <h2 className="display-serif mt-3 text-4xl text-on-surface md:text-5xl">
                From suspicion to evidence.
              </h2>
            </div>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-outline">
              Five stages · seconds
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-5">
            {PIPELINE.map((step, i) => (
              <div key={step.n} className="relative rounded-xl border border-outline-variant/70 bg-surface-container-low/50 p-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-signal">{step.n}</span>
                  {i < PIPELINE.length - 1 && (
                    <ArrowRight className="hidden h-3.5 w-3.5 text-outline/50 md:block" />
                  )}
                </div>
                <h3 className="mt-5 font-display text-sm font-bold uppercase tracking-[0.12em] text-on-surface">
                  {step.title}
                </h3>
                <p className="mt-2 text-[11px] leading-relaxed text-on-surface-variant">{step.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Model facts ───────────────────────────────────────────────── */}
        <section id="model" className="mt-20 scroll-mt-24">
          <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-low/60">
            <div className="grid gap-0 md:grid-cols-12">
              <div className="border-b border-outline-variant/70 p-7 md:col-span-5 md:border-b-0 md:border-r">
                <p className="eyebrow eyebrow-signal">Model status</p>
                <h2 className="display-serif mt-3 text-4xl leading-tight text-on-surface">
                  The model is already on shift.
                </h2>
                <p className="mt-3 text-[13px] leading-relaxed text-on-surface-variant">
                  Trained on the bundled corpus plus verified feedback. Every confident scan feeds the
                  next version, and administrators can retrain on demand.
                </p>
                <div className="mt-6 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-mint animate-blink" />
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-mint">
                    {auto?.retraining ? "Learning now" : "Continuous learning active"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-px bg-outline-variant/50 md:col-span-7 md:grid-cols-2">
                {modelFacts.map((fact) => (
                  <div key={fact.label} className="bg-surface-container-low/80 p-6">
                    <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-outline">{fact.label}</p>
                    <p className="display-serif mt-2 text-4xl text-on-surface">{fact.value}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-outline-variant/70 px-7 py-4 sm:flex-row sm:items-center sm:justify-between">
              <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-outline">
                {auto
                  ? `${auto.logged_samples} predictions captured · ${auto.retrain_count} self-retrains`
                  : "Telemetry connects when the Python backend is running"}
              </span>
              <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-outline">
                TF-IDF · logistic regression · calibrated
              </span>
            </div>
          </div>
        </section>

        {/* ── CTA ───────────────────────────────────────────────────────── */}
        <section className="mt-20">
          <div className="relative overflow-hidden rounded-2xl border border-signal/30 bg-[linear-gradient(150deg,#1b1510_0%,#0d1114_62%,#0a0e11_100%)] p-8 md:p-12">
            <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full border border-signal/15" />
            <div className="absolute -right-6 -top-8 h-40 w-40 rounded-full border border-signal/10" />
            <div className="absolute inset-0 coord-grid opacity-[0.12]" />
            <div className="relative max-w-2xl">
              <p className="eyebrow eyebrow-signal">Next step</p>
              <h2 className="display-serif mt-3 text-4xl leading-tight text-[#eef2ef] md:text-5xl">
                Step into the command center.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#a7b3af]">
                A short guided tour starts automatically the first time you enter. You can skip it at
                any point and replay it later from the sidebar.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <button onClick={onEnter} className="btn-signal group">
                  Enter dashboard
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </button>
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8d9a96]">
                  ~ 45 seconds · skippable
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-outline-variant/60">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-2 px-5 py-6 md:flex-row md:items-center md:justify-between md:px-8">
          <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-outline">
            KarnaKavach · AI & ML phishing defence · academic build
          </p>
          <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-outline">
            Built by Rudra Patel · 2026
          </p>
        </div>
      </footer>
    </div>
  );
}
