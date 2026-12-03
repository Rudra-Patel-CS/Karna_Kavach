import React from "react";
import {
  Shield,
  Download,
  Lock,
  WifiOff,
  Fingerprint,
  KeyRound,
  Ban,
  CheckCircle2,
  Chrome,
  Terminal,
  EyeOff,
  ExternalLink,
} from "lucide-react";

interface BrowserShieldViewProps {
  onOpenAnalyzer?: () => void;
}

export default function BrowserShieldView({ onOpenAnalyzer }: BrowserShieldViewProps) {
  const features = [
    {
      icon: Shield,
      title: "Automatic URL Risk Analysis",
      desc: "Inspects every HTTP/HTTPS navigation in real time using an 8-point local heuristic engine aligned with KarnaKavach's Python URL analyzer.",
    },
    {
      icon: Fingerprint,
      title: "Personalized Trust Guard",
      desc: "Configure official domains for your University, Bank, Email, or Workplace. Detects identity mismatches (e.g. charusat-login.example vs charusat.edu.in) via strict domain-boundary matching.",
    },
    {
      icon: KeyRound,
      title: "Credential Submission Guard",
      desc: "Detects password inputs on high-risk or mismatched pages and warns before ordinary form submission—without ever reading password values, keystrokes, OTPs, or cookies.",
    },
    {
      icon: Ban,
      title: "Persistent declarativeNetRequest Blocking",
      desc: "Synchronizes your personal blacklist with Chrome/Edge dynamic rules so known malicious domains are blocked before loading, surviving restarts and offline states.",
    },
    {
      icon: WifiOff,
      title: "100% Offline-Capable Protection",
      desc: "Even when internet is disconnected or the AI/backend API is unavailable, local URL heuristics, Trust Guard, blocklist enforcement, and local threat history keep working.",
    },
    {
      icon: EyeOff,
      title: "Privacy-First Architecture",
      desc: "URL inspection stays local by default. Optional backend /api/analyze-url calls require explicit consent and automatically strip query parameters and fragments.",
    },
    {
      icon: Shield,
      title: "Gmail Email Shield",
      desc: "Automatically inspects opened emails in Gmail (mail.google.com) for suspicious links, urgency language, and sender identity mismatches, with optional one-click Hybrid ML/AI deep scan.",
    },
  ];

  const installSteps = [
    "Click 'Download Extension (.ZIP)' above to save karnakavach-browser-shield.zip.",
    "Extract the ZIP archive into a permanent folder on your computer.",
    "Open chrome://extensions/ (Google Chrome) or edge://extensions/ (Microsoft Edge).",
    "Enable 'Developer mode' using the toggle in the top-right corner.",
    "Click 'Load unpacked' and select the extracted extension folder.",
    "Pin KarnaKavach Browser Shield to your browser toolbar and open Options to configure your Trust Guard profiles.",
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="glass-panel p-6 md:p-8 rounded-3xl border border-signal/25 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-signal/10 border border-signal/30 text-signal text-[10px] font-mono font-bold uppercase tracking-widest">
            <Chrome className="w-3.5 h-3.5" /> Manifest V3 • Chrome &amp; Edge
          </div>
          <h2 className="font-display text-2xl md:text-3xl font-black tracking-tight text-on-surface">
            KarnaKavach <span className="text-signal">Browser Shield</span>
          </h2>
          <p className="text-xs md:text-sm text-on-surface-variant leading-relaxed">
            Extend KarnaKavach from a manual analyzer into active, real-time browser protection.
            Automatically detect suspicious websites, enforce persistent domain blocklists, guard
            against organizational identity spoofing, and protect credential forms—even offline.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a
              href="/downloads/karnakavach-browser-shield.zip"
              download="karnakavach-browser-shield.zip"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-signal text-background font-display font-black text-xs uppercase tracking-widest hover:opacity-90 transition-all shadow-[0_0_20px_rgba(239,179,95,0.25)]"
            >
              <Download className="w-4 h-4" />
              Download Extension (.ZIP)
            </a>
            {onOpenAnalyzer && (
              <button
                type="button"
                onClick={onOpenAnalyzer}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-outline-variant/30 bg-surface-container-low text-on-surface text-xs font-bold uppercase tracking-wider hover:border-signal/40 transition-all"
              >
                <ExternalLink className="w-4 h-4 text-signal" />
                Open Web Analyzer
              </button>
            )}
          </div>
        </div>

        {/* Mini Extension Popup Preview */}
        <div className="w-full max-w-[320px] shrink-0 rounded-2xl border border-outline-variant/30 bg-[#070b14] p-4 shadow-2xl space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-400" />
              <span className="font-display text-[11px] font-extrabold tracking-widest text-slate-100">
                KARNAKAVACH SHIELD
              </span>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[9px] font-mono font-bold">
              ACTIVE
            </span>
          </div>
          <div className="rounded-lg bg-[#0d1424] border border-slate-800 p-3 flex items-center gap-3">
            <div className="w-12 h-12 rounded-full border-4 border-emerald-500 flex items-center justify-center font-display font-black text-sm text-emerald-400">
              12
            </div>
            <div>
              <div className="text-[10px] font-mono text-emerald-400 font-bold uppercase">Low Risk</div>
              <div className="text-xs font-mono text-slate-200 truncate max-w-[180px]">charusat.edu.in</div>
              <div className="text-[10px] text-slate-400">Trust Guard Verified</div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { label: "Low", color: "text-emerald-400", range: "0–39" },
              { label: "Suspicious", color: "text-amber-400", range: "40–69" },
              { label: "High Risk", color: "text-rose-400", range: "70–100" },
            ].map((tier) => (
              <div key={tier.label} className="rounded-lg bg-[#0d1424] border border-slate-800 py-1.5 px-1">
                <div className={`text-[10px] font-bold ${tier.color}`}>{tier.label}</div>
                <div className="text-[9px] font-mono text-slate-400">{tier.range}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Feature Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {features.map((feat) => {
          const Icon = feat.icon;
          return (
            <div
              key={feat.title}
              className="glass-panel p-5 rounded-2xl border border-outline-variant/25 flex flex-col gap-2.5"
            >
              <div className="w-9 h-9 rounded-lg bg-signal/10 border border-signal/25 flex items-center justify-center">
                <Icon className="w-4 h-4 text-signal" />
              </div>
              <h3 className="font-display font-bold text-xs uppercase tracking-wider text-on-surface">
                {feat.title}
              </h3>
              <p className="text-xs text-on-surface-variant leading-relaxed">{feat.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Installation & Privacy */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel p-6 rounded-3xl border border-signal/20 space-y-4">
          <h3 className="font-display font-black text-xs uppercase tracking-widest text-signal flex items-center gap-2">
            <Terminal className="w-4 h-4" /> Developer Mode Installation (Chrome &amp; Edge)
          </h3>
          <ol className="space-y-2.5">
            {installSteps.map((step, i) => (
              <li key={i} className="flex items-start gap-3 text-xs text-on-surface-variant">
                <span className="w-5 h-5 rounded-full bg-signal/15 border border-signal/30 text-signal font-mono font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="glass-panel p-6 rounded-3xl border border-emerald-500/20 space-y-4">
          <h3 className="font-display font-black text-xs uppercase tracking-widest text-emerald-400 flex items-center gap-2">
            <Lock className="w-4 h-4" /> Security &amp; Privacy Guarantees
          </h3>
          <ul className="space-y-2.5 text-xs text-on-surface-variant">
            {[
              "Zero password, OTP, keystroke, cookie, or session-token collection.",
              "No remotely hosted executable scripts or eval() (strict Manifest V3 CSP).",
              "Does not call generative AI for every visited webpage—runs fast local heuristics first.",
              "Explicitly blacklisted domains always stay blocked until removed by the user.",
              "Works completely offline and without signing in to Firebase.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
