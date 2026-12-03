import React from "react";
import {
  Mail,
  ShieldCheck,
  Download,
  Lock,
  Cpu,
  Link2,
  AlertTriangle,
  CheckCircle2,
  Chrome,
  ArrowRight,
  EyeOff,
  ExternalLink,
} from "lucide-react";

interface GmailExtensionViewProps {
  onOpenAnalyzer?: () => void;
  onOpenBrowserShield?: () => void;
}

export default function GmailExtensionView({
  onOpenAnalyzer,
  onOpenBrowserShield,
}: GmailExtensionViewProps) {
  const pipelineSteps = [
    {
      step: "01",
      title: "Open Any Email in Gmail",
      desc: "When you open an email thread on mail.google.com, the gmailGuard.js content script detects the visible subject, sender address, body text, and embedded links.",
    },
    {
      step: "02",
      title: "Instant Offline Local Scan",
      desc: "Without sending your email anywhere, the extension checks embedded links, urgency/credential keywords, and the sender domain against your Personalized Trust Guard.",
    },
    {
      step: "03",
      title: "Live Shield Bar in Gmail",
      desc: "A compact KarnaKavach Gmail Shield bar appears right above the email body showing Low Risk (0–39), Suspicious (40–69), or High Risk (70–100) with clear reasons.",
    },
    {
      step: "04",
      title: "Optional Deep Scan (ML + AI)",
      desc: "Click 'Deep Scan (Backend ML/AI)' inside Gmail to run KarnaKavach's full Hybrid Engine (Rule Engine + TF-IDF Logistic Regression + Gemini AI) via /api/hybrid-analyze.",
    },
  ];

  const setupSteps = [
    "Download karnakavach-browser-shield.zip and extract it to a folder on your computer.",
    "Open chrome://extensions/ in Google Chrome (or edge://extensions/ in Microsoft Edge).",
    "Enable Developer mode (top-right toggle) and click Load unpacked.",
    "Select the extracted folder (or Karna_Kavach/extension directly).",
    "Open https://mail.google.com/ (refresh if already open) and click any email to see the KarnaKavach Gmail Shield bar.",
    "Optional: Run 'npm run dev' and verify Backend URL is http://localhost:3000 in Extension Settings for Deep Scan (ML/AI).",
  ];

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className="glass-panel p-6 md:p-8 rounded-3xl border border-signal/25 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-signal/10 border border-signal/30 text-signal text-[10px] font-mono font-bold uppercase tracking-widest">
            <Mail className="w-3.5 h-3.5" /> Gmail Protection • mail.google.com
          </div>
          <h2 className="font-display text-2xl md:text-3xl font-black tracking-tight text-on-surface">
            KarnaKavach <span className="text-signal">Gmail Extension</span>
          </h2>
          <p className="text-xs md:text-sm text-on-surface-variant leading-relaxed">
            Scan emails directly inside your Gmail inbox without copying and pasting text.
            KarnaKavach Browser Shield injects a lightweight security bar above every opened
            email—combining instant offline heuristics, Trust Guard sender verification, and
            one-click Hybrid ML/AI Deep Scan.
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
            {onOpenBrowserShield && (
              <button
                type="button"
                onClick={onOpenBrowserShield}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-outline-variant/30 bg-surface-container-low text-on-surface text-xs font-bold uppercase tracking-wider hover:border-signal/40 transition-all"
              >
                <Chrome className="w-4 h-4 text-signal" />
                Browser Shield Overview
              </button>
            )}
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

        {/* Visual Mockup of the In-Gmail Shield Bar */}
        <div className="w-full max-w-[430px] shrink-0 rounded-2xl border border-outline-variant/30 bg-[#070b14] p-4 shadow-2xl space-y-3">
          <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
            In-Gmail Bar Preview (mail.google.com)
          </div>

          {/* Safe Example */}
          <div className="rounded-xl bg-[#0d1424] border border-slate-800 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-extrabold tracking-wider text-signal uppercase">
                  KarnaKavach Gmail Shield
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-[9px] font-bold uppercase">
                  Low Risk (10/100)
                </span>
              </div>
              <span className="px-2 py-1 rounded bg-[#121b30] border border-slate-700 text-[9px] font-bold text-slate-200">
                Deep Scan (Backend ML/AI)
              </span>
            </div>
            <p className="text-[11px] text-slate-300">
              No phishing indicators detected in this email.
            </p>
          </div>

          {/* High Risk Example */}
          <div className="rounded-xl bg-[#0d1424] border border-rose-500/40 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-extrabold tracking-wider text-signal uppercase">
                  KarnaKavach Gmail Shield
                </span>
                <span className="px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/40 text-rose-400 text-[9px] font-bold uppercase">
                  High Risk (85/100)
                </span>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">Hybrid Backend</span>
            </div>
            <ul className="text-[11px] text-rose-200/90 space-y-1 list-disc pl-4">
              <li>Phishing urgency/credential phrases: urgent, verify your account</li>
              <li>Suspicious link (login-verify.example): 75/100</li>
            </ul>
          </div>
        </div>
      </div>

      {/* How It Works Pipeline */}
      <div className="glass-panel p-6 rounded-3xl border border-outline-variant/25 space-y-4">
        <h3 className="font-display font-black text-xs uppercase tracking-widest text-signal flex items-center gap-2">
          <Cpu className="w-4 h-4" /> How the Gmail Extension Works
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {pipelineSteps.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl bg-surface-container-low border border-outline-variant/20 p-4 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-black text-signal">STEP {item.step}</span>
                <ArrowRight className="w-3.5 h-3.5 text-outline-variant" />
              </div>
              <h4 className="font-display font-bold text-xs uppercase tracking-wider text-on-surface">
                {item.title}
              </h4>
              <p className="text-xs text-on-surface-variant leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Detection Capabilities */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-panel p-5 rounded-2xl border border-outline-variant/25 space-y-2">
          <Link2 className="w-5 h-5 text-signal" />
          <h4 className="font-display font-bold text-xs uppercase tracking-wider text-on-surface">
            Embedded Link Inspection
          </h4>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            Extracts up to 10 HTTP/HTTPS links inside the opened Gmail message and scores each for
            raw IP hostnames, URL shorteners, excessive subdomains, and phishing keywords.
          </p>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-outline-variant/25 space-y-2">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <h4 className="font-display font-bold text-xs uppercase tracking-wider text-on-surface">
            Sender Trust Guard
          </h4>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            Checks the sender&apos;s domain against your configured Trust Guard profiles (University,
            Banking, Workplace) to catch display-name or domain impersonation.
          </p>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-outline-variant/25 space-y-2">
          <AlertTriangle className="w-5 h-5 text-amber-400" />
          <h4 className="font-display font-bold text-xs uppercase tracking-wider text-on-surface">
            Local Threat Logging
          </h4>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            Suspicious and High-Risk Gmail detections are automatically recorded in the extension&apos;s
            local Threat History for auditing and CSV/JSON export.
          </p>
        </div>
      </div>

      {/* Setup & Privacy */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel p-6 rounded-3xl border border-signal/20 space-y-4">
          <h3 className="font-display font-black text-xs uppercase tracking-widest text-signal flex items-center gap-2">
            <Chrome className="w-4 h-4" /> Setup &amp; Usage Process
          </h3>
          <ol className="space-y-2.5">
            {setupSteps.map((step, i) => (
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
            <Lock className="w-4 h-4" /> Gmail Privacy Guarantees
          </h3>
          <ul className="space-y-2.5 text-xs text-on-surface-variant">
            {[
              "Inspects only the single email currently opened in your browser tab.",
              "Never reads your full Gmail inbox list, drafts, contacts, or account settings.",
              "Never accesses Gmail cookies, OAuth tokens, passwords, or OTP codes.",
              "Default scan runs 100% locally in JavaScript—no external network call required.",
              "Backend Deep Scan (/api/hybrid-analyze) runs only when you click the button or opt in.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="rounded-xl bg-surface-container-low border border-outline-variant/20 p-3 flex items-start gap-2.5 text-[11px] text-on-surface-variant">
            <EyeOff className="w-4 h-4 text-signal shrink-0 mt-0.5" />
            <span>
              Tip: If Gmail was already open before loading the extension, refresh the Gmail tab once
              so the <span className="font-mono text-on-surface">gmailGuard.js</span> script activates.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
