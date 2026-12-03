import { useState, useEffect } from "react";
import { 
  Shield, 
  TrendingUp, 
  TrendingDown, 
  ShieldCheck, 
  ShieldAlert, 
  Layers, 
  Mail, 
  ArrowUpRight, 
  Clock, 
  Plus, 
  Search,
  CheckCircle,
  HelpCircle,
  Link2,
  X,
  SearchCode,
  MessageSquare,
  ThumbsUp,
  ThumbsDown,
  Target,
  Brain,
  Activity,
  FileText,
  Cpu,
  Compass,
  Globe,
  Lock,
  Unlock,
  Server
} from "lucide-react";
import { Scan, DashboardStats, FeedbackStats, MLStatus } from "../types";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  LineChart,
  Line
} from "recharts";
import { motion, AnimatePresence } from "motion/react";
import { getFeedbackStats } from "../services/feedbackService";
import { fetchMLStatus } from "../services/mlService";

interface DashboardViewProps {
  scans: Scan[];
  onSelectScan: (scan: Scan) => void;
  onInitiateScanMail: () => void;
  userId?: string;
  userName?: string;
  onStartTour?: () => void;
}

export default function DashboardView({ scans, onSelectScan, onInitiateScanMail, userId, userName, onStartTour }: DashboardViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [showUrlModal, setShowUrlModal] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [urlAnalyzing, setUrlAnalyzing] = useState(false);
  const [urlResult, setUrlResult] = useState<any>(null);
  const [urlError, setUrlError] = useState("");
  const [feedbackStats, setFeedbackStats] = useState<FeedbackStats | null>(null);
  const [mlStatus, setMlStatus] = useState<MLStatus | null>(null);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  const firstName = (userName || "Operator").split(/[@\s]/)[0];
  const autoLearning = mlStatus?.auto_learning;

  // Load ML telemetry for everyone; feedback stats need a signed-in user.
  useEffect(() => {
    fetchMLStatus().then(setMlStatus).catch(() => {});
    if (!userId) return;
    getFeedbackStats(userId).then(setFeedbackStats);
  }, [userId]);

  const handleAnalyzeUrl = async () => {
    if (!urlInput.trim()) return;
    setUrlAnalyzing(true);
    setUrlError("");
    setUrlResult(null);

    try {
      const res = await fetch("/api/analyze-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlInput.trim() }),
      });
      if (!res.ok) {
        throw new Error(await res.text());
      }
      const data = await res.json();
      setUrlResult(data);
    } catch (err: any) {
      setUrlError("Failed to analyze URL: " + (err.message || "Unknown error"));
    } finally {
      setUrlAnalyzing(false);
    }
  };

  // Dynamically calculate dashboard statistics from the actual scan list
  const totalScans = scans.length;
  const highRiskCount = scans.filter(s => s.riskLevel === "HIGH").length;
  const medRiskCount = scans.filter(s => s.riskLevel === "MEDIUM").length;
  const lowRiskCount = scans.filter(s => s.riskLevel === "LOW").length;

  const avgConfidenceRaw = scans.length > 0 
      ? scans.reduce((acc, curr) => acc + (curr.confidence || 0), 0) / scans.length 
      : 0;
  const avgConfidence = avgConfidenceRaw > 0 ? Number(avgConfidenceRaw.toFixed(1)) : 100;

  const stats: DashboardStats = {
    totalScans,
    threatsBlocked: highRiskCount + medRiskCount,
    avgConfidence,
    highRiskEmails: highRiskCount
  };

  const totalCircle = scans.length || 1; // avoid div by 0
  
  const distributionData = [
    { name: "Safe", value: Math.round((lowRiskCount / totalCircle) * 100), color: "#7fe0c1" },
    { name: "Suspicious", value: Math.round((medRiskCount / totalCircle) * 100), color: "#efb35f" },
    { name: "Phishing", value: Math.round((highRiskCount / totalCircle) * 100), color: "#ff8d88" },
  ];

  // ── Compute dynamic statistics ──
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  let todayScansCount = 0;
  let weeklyScansCount = 0;
  let monthlyScansCount = 0;
  let totalRiskScoreSum = 0;
  let aiScansCount = 0;
  let mlScansCount = 0;

  const categoryFrequency: Record<string, number> = {};
  const senderFrequency: Record<string, number> = {};
  const domainFrequency: Record<string, number> = {};

  // Group scans for timeline chart (last 7 days)
  const last7Days: { day: string; dateStr: string; volume: number; threats: number }[] = [];
  const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const dayName = daysOfWeek[d.getDay()];
    const dateStr = d.toDateString();
    last7Days.push({ day: dayName, dateStr, volume: 0, threats: 0 });
  }

  scans.forEach(scan => {
    const scanDate = new Date(scan.createdAt);
    totalRiskScoreSum += scan.riskScore;

    // Time ranges
    if (scanDate >= startOfToday) todayScansCount++;
    if (scanDate >= oneWeekAgo) weeklyScansCount++;
    if (scanDate >= oneMonthAgo) monthlyScansCount++;

    // Engine usage
    if (scan.engine === "Gemini AI" || scan.engine === "Hybrid") aiScansCount++;
    if (scan.engine === "Machine Learning" || scan.engine === "Hybrid") mlScansCount++;

    // Categories
    const category = scan.threatCategory || "General Phishing";
    categoryFrequency[category] = (categoryFrequency[category] || 0) + 1;

    // High risk frequencies
    if (scan.riskScore >= 70) {
      // Senders
      const sender = scan.sender || "Anonymous";
      senderFrequency[sender] = (senderFrequency[sender] || 0) + 1;

      // Domains
      let domain = "unknown";
      if (sender.includes("@")) {
        domain = sender.split("@").pop() || "unknown";
      } else if (sender.includes("<") && sender.includes(">")) {
        const match = sender.match(/<([^>]+)>/);
        if (match && match[1].includes("@")) {
          domain = match[1].split("@").pop() || "unknown";
        }
      }
      domainFrequency[domain] = (domainFrequency[domain] || 0) + 1;
    }

    // Timeline grouping
    const scanDateStr = scanDate.toDateString();
    const timelineDay = last7Days.find(day => day.dateStr === scanDateStr);
    if (timelineDay) {
      timelineDay.volume++;
      if (scan.riskScore >= 70) {
        timelineDay.threats++;
      }
    }
  });

  const avgRiskScore = scans.length > 0 ? Math.round(totalRiskScoreSum / scans.length) : 0;

  // Categories list for charts
  const categoryChartData = Object.entries(categoryFrequency).map(([name, value]) => ({
    name,
    value,
  })).sort((a, b) => b.value - a.value);

  const mostCommonThreatCategory = categoryChartData[0]?.name || "None Detected";

  // Top dangerous senders/domains
  const topDangerousSenders = Object.entries(senderFrequency)
    .map(([sender, count]) => ({ sender, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);

  const topDangerousDomains = Object.entries(domainFrequency)
    .map(([domain, count]) => ({ domain, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);

  const weeklyActivityData = last7Days;

  const allScans = scans.filter(scan => {
    const searchLow = searchTerm.toLowerCase();
    return (
      scan.sender.toLowerCase().includes(searchLow) ||
      scan.subject?.toLowerCase().includes(searchLow) ||
      scan.riskLevel.toLowerCase().includes(searchLow)
    );
  });

  return (
    <div className="space-y-4 w-full">
      
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        
        {/* Card 1: Shift briefing + primary action (col-span-5, Accent Bento) */}
        <div id="tour-hero" className="col-span-12 md:col-span-5 bento-card-indigo flex flex-col justify-between min-h-[340px] relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 coord-grid opacity-[0.10]" />
          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full border border-signal/20" />
          <div className="pointer-events-none absolute -right-6 -top-10 h-40 w-40 rounded-full border border-signal/10" />

          <div className="relative z-10">
            <div className="flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[0.24em] text-signal/90">
              <span className="h-1.5 w-1.5 rounded-full bg-signal animate-blink" />
              Shift briefing
            </div>
            <h2 className="display-serif mt-4 text-[30px] leading-[1.06] text-[#eef2ef] md:text-[34px]">
              Good {greeting}, {firstName}.
              <br />
              <span className="text-signal">
                {highRiskCount > 0 ? "Your perimeter is holding." : "The desk is quiet."}
              </span>
            </h2>
            <p className="mt-3 max-w-sm text-[12px] leading-relaxed text-[#a7b3af]">
              {highRiskCount > 0
                ? `${highRiskCount} high-risk ${highRiskCount === 1 ? "message was" : "messages were"} stopped across ${totalScans} ${totalScans === 1 ? "scan" : "scans"}. The model has already folded this traffic into its next training cycle.`
                : "No high-risk traffic has reached the desk yet. Run a scan and the rule engine, ML model and Gemini context analyst will explain the verdict together."}
            </p>
          </div>

          <div className="relative z-10 mt-6 flex flex-col gap-4">
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Scans", value: totalScans },
                { label: "Stopped", value: highRiskCount },
                { label: "Conf.", value: `${avgConfidence}%` },
              ].map((stat) => (
                <div key={stat.label} className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2">
                  <p className="font-mono text-[8px] uppercase tracking-[0.18em] text-[#8d9a96]">{stat.label}</p>
                  <p className="mt-0.5 font-display text-[15px] font-bold text-[#eef2ef]">{stat.value}</p>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.16em] text-mint">
              <span className="h-1.5 w-1.5 rounded-full bg-mint animate-blink" />
              {mlStatus ? `${mlStatus.version_label} · model live` : "Engine uplink establishing"}
            </div>

            <div className="flex gap-2">
              <button
                id="tour-scan-action"
                onClick={onInitiateScanMail}
                className="btn-signal flex-1"
              >
                Run a new scan
                <ArrowUpRight className="h-4 w-4" />
              </button>
              {onStartTour && (
                <button
                  onClick={onStartTour}
                  className="btn-outline shrink-0"
                  aria-label="Start guided tour"
                >
                  <Compass className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Card 2: Recent Secure Communication ScanLogs (col-span-4, Bento List) */}
        <div id="bento-scan-list" className="col-span-12 md:col-span-4 bento-card flex flex-col justify-between min-h-[340px]">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="font-display text-sm font-semibold text-on-surface">Live Reports</h3>
              <p className="text-[10px] text-on-surface-variant font-mono">Recent Scans</p>
            </div>
            <span className="text-[10px] bg-signal/10 text-signal px-2.5 py-0.5 rounded-full border border-signal/20 font-bold uppercase tracking-wider">
              {allScans.length} Reports
            </span>
          </div>

          <div className="flex-grow space-y-2.5 my-2 max-h-[190px] overflow-y-auto pr-1">
            {allScans.slice(0, 4).map((scan) => {
              let indicatorColor = "bg-mint";
              let shadowClass = "";
              if (scan.riskLevel === "HIGH") {
                indicatorColor = "bg-error";
                shadowClass = "shadow-[0_0_8px_var(--color-error)] opacity-80 mix-blend-screen";
              } else if (scan.riskLevel === "MEDIUM") {
                indicatorColor = "bg-orange-500";
              }

              return (
                <div 
                  key={scan.id} 
                  onClick={() => onSelectScan(scan)}
                  className="flex items-center justify-between p-2.5 bg-surface-container-low/50 hover:bg-surface-dim rounded-2xl border border-outline-variant/60 hover:border-primary-fixed-dim/40 cursor-pointer transition-all"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-1.5 h-7 ${indicatorColor} ${shadowClass} rounded-full shrink-0`} />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-on-surface truncate">{scan.sender}</p>
                      <p className="text-[10px] text-on-surface-variant font-medium truncate">{scan.subject || "No Subject"}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-display font-medium text-on-surface-variant shrink-0">
                    {scan.riskScore}%
                  </span>
                </div>
              );
            })}
            {allScans.length === 0 && (
              <div className="h-full flex items-center justify-center py-10">
                <p className="text-xs text-on-surface-variant font-mono">No telemetry files logged.</p>
              </div>
            )}
          </div>

          <div className="relative pt-2">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-outline">
              <Search className="w-3 h-3" />
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search threat levels or sender..."
              className="w-full bg-surface-container-low/40 border border-outline-variant/80 rounded-xl py-2 pl-9 pr-4 text-[10px] text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-fixed-dim/50 font-mono transition-colors"
            />
          </div>
        </div>

        {/* Card 3: Average Risk Score (col-span-12 md:col-span-3, Bento Card) */}
        <div id="bento-accuracy" className="col-span-12 md:col-span-3 bento-card flex flex-col items-center justify-center text-center min-h-[160px]">
          <div className="text-4xl font-display font-bold tracking-tight drop-shadow-[0_0_15px_rgba(255,141,136,0.15)] mb-1"
               style={{ color: avgRiskScore >= 70 ? "#ff8d88" : avgRiskScore >= 35 ? "#efb35f" : "#7fe0c1" }}>
            {avgRiskScore}%
          </div>
          <p className="text-[10px] text-on-surface-variant uppercase tracking-widest font-bold">
            Average Risk Score
          </p>
          <div className="flex gap-1 mt-4">
            <div className="w-1 h-3.5 bg-signal/20 rounded-full" />
            <div className="w-1 h-5.5 bg-signal/40 rounded-full" />
            <div className="w-1 h-2.5 bg-signal/60 rounded-full animate-pulse" />
            <div className="w-1 h-4.5 bg-signal/70 rounded-full" />
            <div className="w-1 h-7.5 bg-[#7fe0c1] rounded-full" />
            <div className="w-1 h-3.5 bg-signal/30 rounded-full animate-pulse" />
          </div>
        </div>

        {/* Card 4: Scan Volumes (col-span-12 md:col-span-3, Bento Card) */}
        <div id="bento-sysmon" className="col-span-12 md:col-span-3 bento-card flex flex-col justify-between min-h-[200px]">
          <div>
            <h3 className="text-[10px] font-bold uppercase text-on-surface-variant tracking-widest mb-4">
              Scan Logs Volume
            </h3>
            <div className="space-y-4">
              <div className="relative">
                <div className="flex justify-between text-[10px] mb-1.5 font-mono">
                  <span className="text-on-surface-variant">Today's Scans</span>
                  <span className="text-primary-fixed-dim font-bold">{todayScansCount}</span>
                </div>
                <div className="w-full h-1 bg-surface-container rounded-full overflow-hidden">
                  <div className="h-full bg-primary-fixed" style={{ width: `${Math.min(100, (todayScansCount / (totalScans || 1)) * 100)}%` }} />
                </div>
              </div>
              
              <div className="relative">
                <div className="flex justify-between text-[10px] mb-1.5 font-mono">
                  <span className="text-on-surface-variant">Weekly Scans</span>
                  <span className="text-[#7fe0c1] font-bold">{weeklyScansCount}</span>
                </div>
                <div className="w-full h-1 bg-surface-container rounded-full overflow-hidden">
                  <div className="h-full bg-[#7fe0c1]" style={{ width: `${Math.min(100, (weeklyScansCount / (totalScans || 1)) * 100)}%` }} />
                </div>
              </div>

              <div className="relative">
                <div className="flex justify-between text-[10px] mb-1.5 font-mono">
                  <span className="text-on-surface-variant">Monthly Scans</span>
                  <span className="text-secondary font-bold">{monthlyScansCount}</span>
                </div>
                <div className="w-full h-1 bg-surface-container rounded-full overflow-hidden">
                  <div className="h-full bg-secondary" style={{ width: `${Math.min(100, (monthlyScansCount / (totalScans || 1)) * 100)}%` }} />
                </div>
              </div>
            </div>
          </div>
          <p className="text-[9px] text-on-surface-variant leading-relaxed pt-2 border-t border-outline-variant/30 mt-4 font-mono">
            Live telemetry tracking active.
          </p>
        </div>

        {/* Card 4b: Feedback Intelligence Stats */}
        {feedbackStats && (
          <div id="bento-feedback" className="col-span-12 md:col-span-4 bento-card flex flex-col justify-between min-h-[200px]">
            <div>
              <h3 className="text-[10px] font-bold uppercase text-on-surface-variant tracking-widest mb-4 flex items-center gap-2">
                <MessageSquare className="w-3.5 h-3.5 text-primary-fixed-dim" />
                Feedback Intelligence
              </h3>
              <div className="space-y-4">
                <div className="relative">
                  <div className="flex justify-between text-[10px] mb-1.5 font-mono">
                    <span className="text-on-surface-variant flex items-center gap-1">
                      <ThumbsUp className="w-3 h-3 text-emerald-400" /> Correct Predictions
                    </span>
                    <span className="text-emerald-400 font-bold">{feedbackStats.correct}</span>
                  </div>
                  <div className="w-full h-1 bg-surface-container rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-700"
                      style={{ width: feedbackStats.total > 0 ? `${(feedbackStats.correct / feedbackStats.total) * 100}%` : "0%" }}
                    />
                  </div>
                </div>
                <div className="relative">
                  <div className="flex justify-between text-[10px] mb-1.5 font-mono">
                    <span className="text-on-surface-variant flex items-center gap-1">
                      <ThumbsDown className="w-3 h-3 text-rose-400" /> Incorrect Predictions
                    </span>
                    <span className="text-rose-400 font-bold">{feedbackStats.incorrect}</span>
                  </div>
                  <div className="w-full h-1 bg-surface-container rounded-full overflow-hidden">
                    <div
                      className="h-full bg-rose-500 transition-all duration-700"
                      style={{ width: feedbackStats.total > 0 ? `${(feedbackStats.incorrect / feedbackStats.total) * 100}%` : "0%" }}
                    />
                  </div>
                </div>
                <div className="relative">
                  <div className="flex justify-between text-[10px] mb-1.5 font-mono">
                    <span className="text-on-surface-variant flex items-center gap-1">
                      <Target className="w-3 h-3 text-primary-fixed-dim" /> Estimated Accuracy
                    </span>
                    <span className="text-primary-fixed-dim font-bold">{feedbackStats.estimatedAccuracy}%</span>
                  </div>
                  <div className="w-full h-1 bg-surface-container rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary-fixed-dim transition-all duration-700"
                      style={{ width: `${feedbackStats.estimatedAccuracy}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
            <p className="text-[9px] text-on-surface-variant leading-relaxed pt-2 border-t border-outline-variant/30 mt-4 font-mono">
              Based on {feedbackStats.total} verified feedback {feedbackStats.total === 1 ? "entry" : "entries"}.
            </p>
          </div>
        )}

        {/* Card 5: Engine Connection Sync (col-span-5, Syncer block) */}
        <div id="bento-sync" className="col-span-12 md:col-span-5 bento-card flex items-center justify-between min-h-[100px]">          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 bg-surface-container-low rounded-xl flex items-center justify-center text-xl border border-outline-variant">
              ☁️
            </div>
            <div className="min-w-0">
              <h4 className="text-xs font-semibold text-on-surface">Cloud Log Sync</h4>
              <p className="text-[10px] text-on-surface-variant font-mono truncate">
                {scans.length > 0 ? `Syncing ${scans.length} audit logs securely...` : "Safe-mode network synchronization active"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-16 h-1.5 bg-surface-container bg-opacity-50 rounded-full overflow-hidden shrink-0">
              <div className="w-[100%] h-full bg-primary-fixed-dim" />
            </div>
            <span className="text-[11px] font-mono text-on-surface-variant">OK</span>
          </div>
        </div>

        {/* Card 6: Risk Spectrum Distribution (col-span-12 md:col-span-4, Donut Chart) */}
        <div id="bento-distribution" className="col-span-12 md:col-span-4 bento-card flex flex-col items-center justify-between min-h-[300px]">
          <h3 className="font-display text-[10px] uppercase font-bold tracking-widest text-on-surface-variant w-full text-left mb-2">
            Risk Spectrum Distribution
          </h3>
          
          <div className="relative w-44 h-44 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distributionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={70}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {distributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>

            {/* Inner Center Label Display */}
            <div className="absolute text-center bg-surface-container-low/80 backdrop-blur-md rounded-full w-24 h-24 flex flex-col items-center justify-center border border-outline-variant shadow-inner">
              <span className="font-display text-xl font-bold text-on-surface tracking-tight">
                {distributionData[0].value}%
              </span>
              <span className="font-mono text-[8px] uppercase tracking-wider text-on-surface-variant">
                BASELINE SAFE
              </span>
            </div>
          </div>

          <div className="flex gap-3.5 mt-3 font-mono text-[9px] justify-center flex-wrap">
            {distributionData.map((d, i) => (
              <span key={i} className="flex items-center gap-1.5 font-semibold text-on-surface-variant">
                <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: d.color }} />
                {d.name} ({d.value}%)
              </span>
            ))}
          </div>
        </div>

        {/* Card 7: Scanning Volume Logs (col-span-12 md:col-span-8, Bar Chart) */}
        <div id="bento-volume" className="col-span-12 md:col-span-8 bento-card min-h-[300px] flex flex-col justify-between">
          <h3 className="font-display text-[10px] uppercase font-bold tracking-widest text-on-surface-variant w-full text-left mb-4">
            Scanning Volume Logs (Weekly Activity)
          </h3>

          <div className="flex-1 w-full h-52 min-h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyActivityData} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                <XAxis 
                  dataKey="day" 
                  tick={{ fill: "#a3a3a3", fontSize: 9, fontFamily: "JetBrains Mono" }} 
                  axisLine={{ stroke: "rgba(255,255,255,0.02)" }}
                  tickLine={false}
                />
                <YAxis 
                  tick={{ fill: "#a3a3a3", fontSize: 9, fontFamily: "JetBrains Mono" }}
                  axisLine={{ stroke: "rgba(255,255,255,0.02)" }}
                  tickLine={false}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: "#171717", 
                    borderColor: "rgba(239, 179, 95, 0.25)", 
                    borderRadius: "0.75rem",
                    fontFamily: "Plus Jakarta Sans, sans-serif" 
                  }}
                  itemStyle={{ fontSize: "11px", color: "#f5f5f5" }}
                />
                <Bar dataKey="volume" fill="rgba(239, 179, 95, 0.16)" stroke="rgba(239, 179, 95, 0.45)" radius={[4, 4, 0, 0]} name="All Scans" />
                <Bar dataKey="threats" fill="#f87171" radius={[4, 4, 0, 0]} name="Defended Phishing" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Card 8: Engine Usage & Threat Categories (col-span-12 md:col-span-4) */}
        <div className="col-span-12 md:col-span-4 bento-card flex flex-col justify-between min-h-[300px]">
          <div>
            <h3 className="text-[10px] font-bold uppercase text-on-surface-variant tracking-widest mb-3 flex items-center gap-1.5 font-display">
              <Cpu className="w-3.5 h-3.5 text-primary-fixed-dim" />
              Engine Usage & Threat Analysis
            </h3>
            
            <div className="space-y-3.5 my-2">
              <div className="p-3 bg-surface-container-low/60 rounded-xl border border-outline-variant/20">
                <span className="text-[9px] uppercase tracking-widest text-outline block mb-1 font-mono">Most Common Category</span>
                <span className="font-display font-black text-[10px] text-[#ff8d88] bg-[#ff8d88]/10 border border-[#ff8d88]/25 px-2.5 py-1 rounded-full uppercase inline-block">
                  {mostCommonThreatCategory}
                </span>
              </div>

              <div className="space-y-2">
                <span className="text-[9px] uppercase tracking-widest text-outline block font-mono">Engine Distribution</span>
                
                <div className="relative">
                  <div className="flex justify-between text-[10px] mb-1 font-mono">
                    <span className="text-on-surface-variant">Cognitive Gemini AI</span>
                    <span className="text-primary-fixed-dim font-bold">{aiScansCount} scans</span>
                  </div>
                  <div className="w-full h-1 bg-surface-container rounded-full overflow-hidden">
                    <div className="h-full bg-primary-fixed" style={{ width: `${Math.min(100, (aiScansCount / (totalScans || 1)) * 100)}%` }} />
                  </div>
                </div>

                <div className="relative">
                  <div className="flex justify-between text-[10px] mb-1 font-mono">
                    <span className="text-on-surface-variant">Machine Learning</span>
                    <span className="text-secondary font-bold">{mlScansCount} scans</span>
                  </div>
                  <div className="w-full h-1 bg-surface-container rounded-full overflow-hidden">
                    <div className="h-full bg-secondary" style={{ width: `${Math.min(100, (mlScansCount / (totalScans || 1)) * 100)}%` }} />
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <p className="text-[9px] text-on-surface-variant leading-relaxed pt-2 border-t border-outline-variant/30 font-mono">
            Hybrid analyzer fusion weight is rule 25% | ML 35% | AI 40%.
          </p>
        </div>

        {/* Card 9: Top Dangerous Senders & Domains (col-span-12 md:col-span-4) */}
        <div className="col-span-12 md:col-span-4 bento-card flex flex-col justify-between min-h-[300px]">
          <div>
            <h3 className="text-[10px] font-bold uppercase text-on-surface-variant tracking-widest mb-3 flex items-center gap-1.5 font-display">
              <ShieldAlert className="w-3.5 h-3.5 text-error animate-pulse" />
              Sender / Domain Threat Indicators
            </h3>
            
            <div className="space-y-3">
              <div>
                <span className="text-[9px] uppercase tracking-widest text-outline block mb-1 font-mono">Top Dangerous Senders</span>
                <div className="space-y-1.5">
                  {topDangerousSenders.map(({ sender, count }) => (
                    <div key={sender} className="flex justify-between items-center text-xs p-1.5 bg-surface-container-lowest/80 border border-outline-variant/15 rounded-lg">
                      <span className="truncate max-w-[180px] font-mono text-[9px] font-semibold text-neutral-300">{sender}</span>
                      <span className="text-error font-mono text-[9px] font-bold shrink-0">{count} events</span>
                    </div>
                  ))}
                  {topDangerousSenders.length === 0 && (
                    <span className="text-[10px] text-outline font-mono block">No high-risk vectors detected yet.</span>
                  )}
                </div>
              </div>

              <div>
                <span className="text-[9px] uppercase tracking-widest text-outline block mb-1 font-mono">Top Dangerous Domains</span>
                <div className="space-y-1.5">
                  {topDangerousDomains.map(({ domain, count }) => (
                    <div key={domain} className="flex justify-between items-center text-xs p-1.5 bg-surface-container-lowest/80 border border-outline-variant/15 rounded-lg">
                      <span className="truncate max-w-[180px] font-mono text-[9px] font-bold text-neutral-300">{domain}</span>
                      <span className="text-error font-mono text-[9px] font-bold shrink-0">{count} events</span>
                    </div>
                  ))}
                  {topDangerousDomains.length === 0 && (
                    <span className="text-[10px] text-outline font-mono block">No high-risk domains flagged.</span>
                  )}
                </div>
              </div>
            </div>
          </div>
          <p className="text-[9px] text-on-surface-variant leading-relaxed pt-2 border-t border-outline-variant/30 font-mono">
            Domains extracted from high-severity (risk score &gt;= 70) events.
          </p>
        </div>

        {/* Card 10: Self-learning model status (col-span-12 md:col-span-4) */}
        <div id="tour-self-learning" className="col-span-12 md:col-span-4 bento-card flex flex-col justify-between min-h-[300px]">
          <div>
            <div className="mb-3 flex items-start justify-between gap-2">
              <h3 className="flex items-center gap-1.5 font-display text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                <Brain className="w-3.5 h-3.5 text-mint" />
                Self-learning model
              </h3>
              <span className={`chip ${autoLearning?.retraining ? "chip-signal" : "chip-mint"}`}>
                {autoLearning?.retraining ? "training" : "continuous"}
              </span>
            </div>
            
            {mlStatus ? (
              <div className="space-y-2">
                {[
                  { label: "Active model", val: mlStatus.version_label },
                  { label: "Model accuracy", val: mlStatus.metrics ? `${(mlStatus.metrics.accuracy * 100).toFixed(1)}%` : "Under retraining" },
                  { label: "Training corpus", val: `${(mlStatus.metrics?.dataset_size ?? mlStatus.dataset_size).toLocaleString()} samples` },
                  { label: "Auto-learned", val: autoLearning ? `${autoLearning.usable_samples.toLocaleString()} samples` : "0 samples" },
                  { label: "Self-retrains", val: autoLearning ? `${autoLearning.retrain_count}` : "0" },
                ].map(({ label, val }) => (
                  <div key={label} className="flex justify-between items-center py-1.5 border-b border-outline-variant/10 last:border-0 last:pb-0">
                    <span className="text-xs text-on-surface-variant font-medium">{label}</span>
                    <span className="font-mono text-xs font-bold text-on-surface">{val}</span>
                  </div>
                ))}

                <div className="pt-1">
                  <div className="flex justify-between text-[9px] font-mono mb-1.5">
                    <span className="text-outline uppercase tracking-[0.14em]">Next training batch</span>
                    <span className="text-mint font-bold">
                      {autoLearning ? `${autoLearning.pending_samples}/${autoLearning.batch_size}` : "—"}
                    </span>
                  </div>
                  <div className="w-full h-1 bg-surface-container rounded-full overflow-hidden">
                    <div
                      className="h-full bg-mint transition-all duration-700"
                      style={{
                        width: `${
                          autoLearning
                            ? Math.min(100, (autoLearning.pending_samples / Math.max(1, autoLearning.batch_size)) * 100)
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-6 flex items-center justify-center gap-2 text-outline-variant">
                <span className="w-4 h-4 border-2 border-outline-variant border-t-transparent rounded-full animate-spin" />
                <span className="text-xs font-mono">Connecting ML subsystem...</span>
              </div>
            )}
          </div>
          <p className="text-[9px] text-on-surface-variant leading-relaxed pt-2 border-t border-outline-variant/30 font-mono">
            {autoLearning
              ? `${autoLearning.predictions_seen} predictions observed · ${autoLearning.min_confidence}% confidence gate · admin feedback overrides auto-labels.`
              : "Model parameters sync with every retraining cycle."}
          </p>
        </div>

        {/* Card 11: Recent Security Activities (col-span-12) */}
        <div className="col-span-12 bento-card min-h-[220px]">
          <h3 className="text-[10px] font-bold uppercase text-on-surface-variant tracking-widest mb-4 flex items-center gap-1.5 font-display">
            <Activity className="w-4 h-4 text-primary-fixed-dim" />
            Recent Security Telemetry Log Activity Timeline
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3.5 mt-2">
            {scans.slice(0, 5).map((scan, i) => {
              const riskColor = scan.riskLevel === "HIGH" ? "border-error/25 bg-error/5 text-error" : scan.riskLevel === "MEDIUM" ? "border-secondary-container/20 bg-secondary-container/5 text-secondary" : "border-primary-fixed-dim/10 bg-primary-container/2 text-primary-fixed-dim";
              return (
                <div key={scan.id || i} onClick={() => onSelectScan(scan)} className={`p-3 rounded-2xl border transition-all hover:scale-[1.02] cursor-pointer flex flex-col justify-between gap-3 ${riskColor}`}>
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-mono text-[9px] text-neutral-400">{new Date(scan.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                      <span className="font-display font-black text-xs">{scan.riskScore}%</span>
                    </div>
                    <p className="font-sans font-bold text-xs truncate text-on-surface mb-0.5">{scan.sender}</p>
                    <p className="font-sans text-[10px] truncate text-on-surface-variant">{scan.subject || "No Subject"}</p>
                  </div>
                  <span className="font-mono text-[8px] uppercase tracking-wider block font-black border-t border-white/5 pt-2">
                    {scan.riskLevel} Risk • {scan.engine || "Hybrid"}
                  </span>
                </div>
              );
            })}
            {scans.length === 0 && (
              <div className="col-span-5 py-8 text-center text-xs text-neutral-500 font-mono">
                No telemetry history registered in Firestore database logs.
              </div>
            )}
          </div>
        </div>

      </div>

      <AnimatePresence>
        {showUrlModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.94, y: 24, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.94, y: 24, opacity: 0 }}
              transition={{ type: "spring", duration: 0.35 }}
              className="glass-panel w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl border border-outline-variant/30 flex flex-col relative shadow-2xl"
            >
              <div className="p-6 border-b border-outline-variant/20 flex items-center justify-between sticky top-0 bg-surface-container/95 backdrop-blur-md z-10">
                <div>
                  <h3 className="font-display font-black text-sm uppercase tracking-widest text-[#efb35f] flex items-center gap-2">
                    <Link2 className="w-4 h-4 text-primary-fixed-dim" />
                    Deep URL Forensic Inspector
                  </h3>
                  <p className="text-[11px] text-on-surface-variant mt-0.5">
                    8-point structural, protocol, subdomain, obfuscation &amp; redirect threat analysis
                  </p>
                </div>
                <button 
                  onClick={() => setShowUrlModal(false)}
                  className="p-1.5 rounded-full hover:bg-surface-dim/40 text-on-surface-variant transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <label className="font-sans text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                      Target URL
                    </label>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[
                        { label: "Safe Sample", url: "https://charusat.edu.in" },
                        { label: "Suspicious IP", url: "http://192.168.1.50/login/verify" },
                        { label: "Shortener", url: "https://bit.ly/3xVerifyAccount" },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setUrlInput(preset.url)}
                          className="text-[9px] font-mono uppercase tracking-wider px-2 py-0.5 rounded border border-outline-variant/30 text-on-surface-variant hover:border-signal/50 hover:text-signal transition-colors"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      className="flex-1 bg-surface-container-lowest border border-outline-variant/30 rounded-xl px-4 py-3 text-sm text-on-surface font-mono placeholder:text-outline-variant/40 focus:outline-none focus:border-primary-fixed-dim focus:ring-1 focus:ring-primary-fixed-dim/30 transition-all"
                      placeholder="https://verify.paypal-security.com/login"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAnalyzeUrl()}
                    />
                    <button
                      onClick={handleAnalyzeUrl}
                      disabled={urlAnalyzing || !urlInput.trim()}
                      className="bg-primary-fixed text-on-primary-fixed px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-primary-fixed-dim transition-all disabled:opacity-50 flex items-center justify-center gap-2 shrink-0"
                    >
                      {urlAnalyzing ? (
                        <>
                          <span className="w-4 h-4 border-2 border-on-primary-fixed border-t-transparent rounded-full animate-spin" />
                          <span>Scanning</span>
                        </>
                      ) : (
                        <>
                          <SearchCode className="w-4 h-4" />
                          <span>Scan URL</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Animated Scanning Radar State */}
                <AnimatePresence>
                  {urlAnalyzing && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="rounded-2xl border border-signal/30 bg-signal/5 p-6 flex flex-col items-center justify-center gap-4 text-center"
                    >
                      <div className="relative w-16 h-16 flex items-center justify-center">
                        <motion.div
                          animate={{ scale: [1, 1.45, 1], opacity: [0.6, 0, 0.6] }}
                          transition={{ repeat: Infinity, duration: 1.5 }}
                          className="absolute inset-0 rounded-full border-2 border-signal"
                        />
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                          className="w-12 h-12 rounded-full border-2 border-t-signal border-r-transparent border-b-signal/30 border-l-transparent flex items-center justify-center"
                        >
                          <Globe className="w-5 h-5 text-signal" />
                        </motion.div>
                      </div>
                      <div className="space-y-1">
                        <p className="font-display font-bold text-xs uppercase tracking-widest text-signal">
                          Running Deep URL Inspection...
                        </p>
                        <p className="font-mono text-[10px] text-on-surface-variant">
                          Checking hostname, SSL protocol, subdomains, shorteners, entropy &amp; redirect parameters
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {urlError && (
                  <div className="p-3 rounded-lg bg-error/10 border border-error/20 flex flex-col gap-1">
                    <span className="text-error font-bold text-xs">Analysis Interrupted</span>
                    <span className="text-error/80 text-[11px]">{urlError}</span>
                  </div>
                )}

                {urlResult && !urlAnalyzing && (
                  <motion.div 
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="flex flex-col gap-5 mt-1"
                  >
                    {/* Top Verdict + Animated Score Ring */}
                    <div
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl border" 
                      style={{
                        borderColor: urlResult.risk_score >= 70 ? 'rgba(239, 68, 68, 0.35)' : urlResult.risk_score >= 40 ? 'rgba(234, 179, 8, 0.35)' : 'rgba(34, 197, 94, 0.35)',
                        backgroundColor: urlResult.risk_score >= 70 ? 'rgba(239, 68, 68, 0.06)' : urlResult.risk_score >= 40 ? 'rgba(234, 179, 8, 0.06)' : 'rgba(34, 197, 94, 0.06)'
                      }}
                    >
                      <div className="flex items-center gap-4">
                        {/* Animated Circular Gauge */}
                        <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                          <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                            <circle cx="32" cy="32" r="26" fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth="6" />
                            <motion.circle
                              cx="32"
                              cy="32"
                              r="26"
                              fill="none"
                              stroke={urlResult.risk_score >= 70 ? '#ef4444' : urlResult.risk_score >= 40 ? '#eab308' : '#22c55e'}
                              strokeWidth="6"
                              strokeLinecap="round"
                              strokeDasharray={163.36}
                              initial={{ strokeDashoffset: 163.36 }}
                              animate={{ strokeDashoffset: 163.36 - (163.36 * Math.min(100, urlResult.risk_score)) / 100 }}
                              transition={{ duration: 0.7, ease: "easeOut" }}
                            />
                          </svg>
                          <span className="absolute font-mono text-sm font-black text-on-surface">
                            {urlResult.risk_score}
                          </span>
                        </div>

                        <div className="flex flex-col gap-1 min-w-0">
                          <span className="text-[10px] uppercase font-bold tracking-widest text-on-surface-variant">
                            URL Verdict
                          </span>
                          <span
                            className="font-display font-black text-2xl leading-none"
                            style={{
                              color: urlResult.risk_score >= 70 ? '#ef4444' : urlResult.risk_score >= 40 ? '#eab308' : '#22c55e'
                            }}
                          >
                            {urlResult.classification}
                          </span>
                          <span className="font-mono text-[11px] text-on-surface-variant truncate max-w-[360px]">
                            {urlResult.url}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap sm:flex-col items-start sm:items-end gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase ${
                            urlResult.https
                              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                              : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                          }`}
                        >
                          {urlResult.https ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                          {urlResult.https ? "HTTPS Encrypted" : "Unencrypted HTTP"}
                        </span>
                        <span className="text-[10px] font-mono text-on-surface-variant">
                          Length: {String(urlResult.url || "").length} chars
                        </span>
                      </div>
                    </div>

                    {/* Structural Telemetry Grid */}
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-widest text-on-surface-variant block mb-2.5">
                        Structural &amp; Network Telemetry
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {[
                          { label: "Domain", value: urlResult.domain || "—", icon: Globe },
                          { label: "Subdomain", value: urlResult.subdomain || "None", icon: Layers },
                          {
                            label: "Protocol & Port",
                            value: `${String(urlResult.protocol || "http").toUpperCase()} : ${urlResult.port ?? 80}`,
                            icon: Server,
                          },
                          {
                            label: "IP Hostname",
                            value: urlResult.ip ? urlResult.ip : "Domain-based",
                            warn: Boolean(urlResult.ip),
                            icon: Cpu,
                          },
                          {
                            label: "Open Redirects",
                            value: urlResult.redirects ? "Redirect Param Found" : "None Detected",
                            warn: Boolean(urlResult.redirects),
                            icon: ArrowUpRight,
                          },
                          {
                            label: "Query Parameters",
                            value: urlResult.parameters ? urlResult.parameters : "None",
                            icon: FileText,
                          },
                        ].map((item, idx) => {
                          const Icon = item.icon;
                          return (
                            <motion.div
                              key={item.label}
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: 0.05 * idx }}
                              className={`rounded-xl p-3 border ${
                                item.warn
                                  ? "bg-rose-500/10 border-rose-500/30"
                                  : "bg-surface-container-low border-outline-variant/20"
                              }`}
                            >
                              <div className="flex items-center gap-1.5 text-[9px] uppercase font-bold tracking-wider text-on-surface-variant">
                                <Icon className="w-3 h-3 text-signal" />
                                {item.label}
                              </div>
                              <div
                                className={`mt-1 font-mono text-xs font-bold truncate ${
                                  item.warn ? "text-rose-300" : "text-on-surface"
                                }`}
                                title={String(item.value)}
                              >
                                {item.value}
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Detected Indicators */}
                    <div className="flex flex-col gap-2">
                      <span className="text-[10px] uppercase font-bold tracking-widest text-on-surface-variant">
                        Detected Risk Indicators ({urlResult.reasons?.length || 0})
                      </span>
                      {urlResult.reasons && urlResult.reasons.length > 0 ? (
                        <ul className="flex flex-col gap-2">
                          {urlResult.reasons.map((reason: string, i: number) => (
                            <motion.li
                              key={i}
                              initial={{ opacity: 0, x: -8 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: 0.08 * i }}
                              className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-neutral-200"
                            >
                              <ShieldAlert className="w-4 h-4 text-error mt-0.5 shrink-0" />
                              <span className="leading-snug">{reason}</span>
                            </motion.li>
                          ))}
                        </ul>
                      ) : (
                        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-300">
                          <CheckCircle className="w-4 h-4 shrink-0" />
                          <span>No suspicious URL patterns, IP hosts, shorteners, or obfuscation detected.</span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating action buttons for quick scanning */}
      <div className="fixed bottom-8 right-8 flex flex-col gap-3 z-40">
        <button
          onClick={() => setShowUrlModal(true)}
          className="group relative flex h-12 w-12 cursor-pointer select-none items-center justify-center rounded-full border border-outline-variant bg-surface-container-high text-signal shadow-xl transition-all hover:scale-105 hover:border-signal/40 hover:bg-surface-container-highest active:scale-95"
        >
          <Link2 className="h-5 w-5 transition-transform group-hover:scale-110" />
          <span className="pointer-events-none absolute right-14 whitespace-nowrap rounded-md border border-outline-variant bg-surface-container-high px-3 py-1 font-mono text-[9px] font-bold uppercase tracking-widest text-signal opacity-0 shadow-md transition-opacity group-hover:opacity-100">
            Scan URL link
          </span>
        </button>

        <button
          onClick={onInitiateScanMail}
          className="group relative flex h-14 w-14 cursor-pointer select-none items-center justify-center rounded-full bg-signal text-ink shadow-[0_4px_25px_rgba(239,179,95,0.35)] transition-all hover:scale-105 hover:bg-primary-fixed hover:shadow-[0_4px_30px_rgba(239,179,95,0.5)] active:scale-95"
        >
          <Mail className="h-5 w-5 transition-transform group-hover:rotate-6" />
          <span className="pointer-events-none absolute right-16 whitespace-nowrap rounded-md border border-outline-variant bg-surface-container-high px-3 py-1 font-mono text-[9px] font-bold uppercase tracking-widest text-signal opacity-0 shadow-md transition-opacity group-hover:opacity-100">
            Scan email payload
          </span>
        </button>
      </div>

    </div>
  );
}
