import { getStats, getSettings } from "./utils/storage.js";

const els = {
  protectionToggle: document.getElementById("protectionToggle"),
  statusDot: document.getElementById("statusDot"),
  statusText: document.getElementById("statusText"),
  siteHost: document.getElementById("siteHost"),
  siteProtocol: document.getElementById("siteProtocol"),
  lastScanTime: document.getElementById("lastScanTime"),
  backendStatus: document.getElementById("backendStatus"),
  riskCircle: document.getElementById("riskCircle"),
  riskScore: document.getElementById("riskScore"),
  riskBadge: document.getElementById("riskBadge"),
  threatCount: document.getElementById("threatCount"),
  analysisSource: document.getElementById("analysisSource"),
  indicatorList: document.getElementById("indicatorList"),
  btnScanNow: document.getElementById("btnScanNow"),
  btnBlockDomain: document.getElementById("btnBlockDomain"),
  btnTrustDomain: document.getElementById("btnTrustDomain"),
  btnOpenAnalyzer: document.getElementById("btnOpenAnalyzer"),
  statAnalyzed: document.getElementById("statAnalyzed"),
  statSuspicious: document.getElementById("statSuspicious"),
  statBlocked: document.getElementById("statBlocked"),
  navDashboard: document.getElementById("navDashboard"),
  navHistory: document.getElementById("navHistory"),
  navTrustGuard: document.getElementById("navTrustGuard"),
  navSettings: document.getElementById("navSettings"),
};

let activeTab = null;
let currentScan = null;
let currentSettings = null;

function setCircleScore(score, classification) {
  const circumference = 264;
  const pct = Math.min(100, Math.max(0, Number(score) || 0)) / 100;
  els.riskCircle.style.strokeDashoffset = String(circumference - pct * circumference);

  let color = "#10b981";
  els.riskBadge.className = "risk-badge";
  if (classification === "High Risk") {
    color = "#ef4444";
    els.riskBadge.classList.add("high");
  } else if (classification === "Suspicious") {
    color = "#f59e0b";
    els.riskBadge.classList.add("suspicious");
  }
  els.riskCircle.style.stroke = color;
  els.riskScore.textContent = String(Math.round(score || 0));
  els.riskBadge.textContent = (classification || "Low Risk").toUpperCase();
}

function renderScan(scan, settings, backendHealth) {
  currentScan = scan;
  currentSettings = settings;
  els.protectionToggle.checked = Boolean(settings?.protectionEnabled);

  if (!settings?.protectionEnabled) {
    els.statusDot.className = "dot off";
    els.statusText.textContent = "Protection Disabled";
  } else if (scan?.classification === "High Risk") {
    els.statusDot.className = "dot danger";
    els.statusText.textContent = "High Risk Threat Detected";
  } else if (scan?.classification === "Suspicious") {
    els.statusDot.className = "dot warn";
    els.statusText.textContent = "Suspicious Activity Flagged";
  } else {
    els.statusDot.className = "dot";
    els.statusText.textContent = "Real-Time Protection Active";
  }

  if (backendHealth?.online) {
    els.backendStatus.textContent = "Online — Backend Connected";
  } else if (typeof navigator !== "undefined" && !navigator.onLine) {
    els.backendStatus.textContent = "Offline — Local Protection Active";
  } else {
    els.backendStatus.textContent = "Backend Unavailable — Local Protection Active";
  }

  if (!scan || !scan.supported) {
    els.siteHost.textContent = activeTab?.url ? "Internal / Unsupported Page" : "No Active Webpage";
    els.siteProtocol.textContent = "N/A";
    els.lastScanTime.textContent = "Not applicable";
    setCircleScore(0, "Low Risk");
    els.threatCount.textContent = "0 threats detected";
    els.analysisSource.textContent = "Local Heuristics";
    els.btnScanNow.disabled = true;
    els.btnBlockDomain.disabled = true;
    els.btnTrustDomain.disabled = true;
    renderIndicators([]);
    return;
  }

  els.btnScanNow.disabled = false;
  els.btnBlockDomain.disabled = false;
  els.btnTrustDomain.disabled = false;

  els.siteHost.textContent = scan.hostname || "Unknown";
  els.siteProtocol.textContent = scan.protocol || "https";
  els.lastScanTime.textContent = scan.scannedAt
    ? `Scanned ${new Date(scan.scannedAt).toLocaleTimeString()}`
    : "Just now";

  setCircleScore(scan.riskScore, scan.classification);
  const count = Array.isArray(scan.indicators) ? scan.indicators.length : 0;
  els.threatCount.textContent = `${count} indicator${count === 1 ? "" : "s"} detected`;
  els.analysisSource.textContent = scan.source || "Local Heuristics";
  renderIndicators(scan.indicators || []);
}

function renderIndicators(indicators) {
  els.indicatorList.textContent = "";
  if (!indicators || indicators.length === 0) {
    const li = document.createElement("li");
    li.textContent = "No suspicious URL or Trust Guard indicators detected.";
    els.indicatorList.appendChild(li);
    return;
  }
  for (const ind of indicators.slice(0, 5)) {
    const li = document.createElement("li");
    if (ind.severity === "high") li.classList.add("high");
    else if (ind.severity === "medium") li.classList.add("medium");
    li.textContent = `${ind.name}: ${ind.explanation}`;
    els.indicatorList.appendChild(li);
  }
}

async function refreshStats() {
  const stats = await getStats();
  els.statAnalyzed.textContent = String(stats.websitesAnalyzed || 0);
  els.statSuspicious.textContent = String(stats.suspiciousDetected || 0);
  els.statBlocked.textContent = String(stats.threatsBlocked || 0);
}

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  activeTab = tab || null;

  await refreshStats();

  chrome.runtime.sendMessage(
    { type: "GET_TAB_SCAN", tabId: activeTab?.id, url: activeTab?.url },
    (resp) => {
      if (resp?.ok) {
        renderScan(resp.scan, resp.settings, resp.backendHealth);
      }
    }
  );
}

els.protectionToggle.addEventListener("change", () => {
  chrome.runtime.sendMessage(
    {
      type: "TOGGLE_PROTECTION",
      enabled: els.protectionToggle.checked,
      tabId: activeTab?.id,
    },
    (resp) => {
      if (resp?.ok) {
        renderScan(currentScan, resp.settings, null);
      }
    }
  );
});

els.btnScanNow.addEventListener("click", () => {
  if (!activeTab) return;
  els.btnScanNow.disabled = true;
  els.btnScanNow.textContent = "Scanning...";
  chrome.runtime.sendMessage(
    {
      type: "SCAN_CURRENT_TAB",
      tabId: activeTab.id,
      url: activeTab.url,
      forceBackend: Boolean(currentSettings?.backendConsent),
    },
    async (resp) => {
      els.btnScanNow.disabled = false;
      els.btnScanNow.textContent = "Scan Website";
      if (resp?.ok) {
        renderScan(resp.scan, resp.settings, resp.backendHealth);
        await refreshStats();
      }
    }
  );
});

els.btnBlockDomain.addEventListener("click", () => {
  if (!currentScan?.hostname) return;
  chrome.runtime.sendMessage(
    {
      type: "BLOCK_DOMAIN",
      domain: currentScan.hostname,
      reason: `Manually blocked from popup (Risk Score: ${currentScan.riskScore}/100)`,
    },
    async (resp) => {
      if (resp?.ok) {
        els.btnBlockDomain.textContent = "Blocked!";
        await refreshStats();
        if (activeTab?.id) {
          const warnUrl = chrome.runtime.getURL(
            `warning.html?blocked=${encodeURIComponent(currentScan.hostname)}&reason=${encodeURIComponent("Blocked by user")}&source=blacklist`
          );
          chrome.tabs.update(activeTab.id, { url: warnUrl });
        }
      }
    }
  );
});

els.btnTrustDomain.addEventListener("click", () => {
  if (!currentScan?.hostname) return;
  chrome.runtime.sendMessage(
    {
      type: "TRUST_DOMAIN",
      domain: currentScan.hostname,
      note: "Marked trusted from popup",
    },
    (resp) => {
      if (resp?.ok) {
        els.btnTrustDomain.textContent = "Trusted ✓";
        els.btnScanNow.click();
      }
    }
  );
});

els.btnOpenAnalyzer.addEventListener("click", async () => {
  const settings = await getSettings();
  const base = (settings.backendUrl || "http://localhost:3000").replace(/\/+$/, "");
  // Privacy-safe: never pass query parameters or sensitive paths; pass only sanitized hostname in hash
  const safeHost = currentScan?.hostname ? `#shield-host=${encodeURIComponent(currentScan.hostname)}` : "";
  chrome.tabs.create({ url: `${base}/${safeHost}` });
});

els.navDashboard.addEventListener("click", async () => {
  const settings = await getSettings();
  const base = (settings.backendUrl || "http://localhost:3000").replace(/\/+$/, "");
  chrome.tabs.create({ url: base });
});

els.navHistory.addEventListener("click", () => {
  chrome.tabs.create({ url: chrome.runtime.getURL("history.html") });
});

els.navTrustGuard.addEventListener("click", () => {
  chrome.tabs.create({ url: chrome.runtime.getURL("options.html#trust-guard") });
});

els.navSettings.addEventListener("click", () => {
  chrome.tabs.create({ url: chrome.runtime.getURL("options.html#settings") });
});

init();
