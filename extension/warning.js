import { getStorage } from "./utils/storage.js";

const params = new URLSearchParams(window.location.search);
const targetUrl = params.get("url") || "";
const blockedDomain = params.get("blocked") || params.get("domain") || "";
const reasonParam = params.get("reason") || "";
const sourceParam = params.get("source") || "analysis";
const scoreParam = params.get("score");
const tabIdParam = Number(params.get("tabId") || 0);

const els = {
  targetDomain: document.getElementById("targetDomain"),
  riskScoreText: document.getElementById("riskScoreText"),
  sourceText: document.getElementById("sourceText"),
  mismatchBox: document.getElementById("mismatchBox"),
  mismatchText: document.getElementById("mismatchText"),
  evidenceList: document.getElementById("evidenceList"),
  detailsPanel: document.getElementById("detailsPanel"),
  recList: document.getElementById("recList"),
  blacklistNotice: document.getElementById("blacklistNotice"),
  btnReturnSafety: document.getElementById("btnReturnSafety"),
  btnViewDetails: document.getElementById("btnViewDetails"),
  btnReportSite: document.getElementById("btnReportSite"),
  btnContinueRisk: document.getElementById("btnContinueRisk"),
  actionStatus: document.getElementById("actionStatus"),
};

async function init() {
  const { lastWarningScan } = await getStorage(["lastWarningScan"]);
  const scan = lastWarningScan && (!blockedDomain || lastWarningScan.hostname === blockedDomain)
    ? lastWarningScan
    : null;

  const displayHost = blockedDomain || scan?.hostname || targetUrl || "Unknown Website";
  els.targetDomain.textContent = displayHost;

  const isBlacklist = sourceParam === "blacklist" || Boolean(scan?.isBlacklisted);
  const score = scoreParam ? Number(scoreParam) : scan?.riskScore;
  els.riskScoreText.textContent = Number.isFinite(score) ? `${score}/100 (${isBlacklist ? "Blocked" : "High Risk"})` : (isBlacklist ? "100/100 (Blacklisted)" : "High Risk");
  els.sourceText.textContent = isBlacklist ? "Persistent Blacklist (declarativeNetRequest)" : (scan?.source || "KarnaKavach Shield");

  if (scan?.identityMismatch) {
    els.mismatchBox.classList.remove("hidden");
    els.mismatchText.textContent = scan.identityMismatch.explanation;
  }

  els.evidenceList.textContent = "";
  const indicators = scan?.indicators || [];
  if (indicators.length > 0) {
    for (const ind of indicators) {
      const li = document.createElement("li");
      li.textContent = `[${String(ind.severity || "high").toUpperCase()}] ${ind.name} — ${ind.explanation}`;
      els.evidenceList.appendChild(li);

      if (ind.recommendedAction) {
        const rec = document.createElement("li");
        rec.textContent = `${ind.name}: ${ind.recommendedAction}`;
        els.recList.appendChild(rec);
      }
    }
  } else {
    const li = document.createElement("li");
    li.textContent = reasonParam || "This website was blocked by your KarnaKavach Browser Shield security policy.";
    els.evidenceList.appendChild(li);

    const rec = document.createElement("li");
    rec.textContent = "Return to safety or review your blacklist settings in Extension Options.";
    els.recList.appendChild(rec);
  }

  if (isBlacklist) {
    els.blacklistNotice.classList.remove("hidden");
    els.btnContinueRisk.classList.add("hidden");
    els.btnReportSite.textContent = "Manage Blacklist in Options";
  } else if (targetUrl) {
    els.btnContinueRisk.classList.remove("hidden");
  }
}

els.btnReturnSafety.addEventListener("click", () => {
  if (window.history.length > 1) {
    window.history.back();
  } else {
    window.location.href = "about:blank";
  }
});

els.btnViewDetails.addEventListener("click", () => {
  els.detailsPanel.classList.toggle("hidden");
});

els.btnReportSite.addEventListener("click", () => {
  if (sourceParam === "blacklist") {
    chrome.tabs.create({ url: chrome.runtime.getURL("options.html#blacklist") });
    return;
  }
  const domainToBlock = blockedDomain || (targetUrl ? new URL(targetUrl).hostname : "");
  if (!domainToBlock) return;

  chrome.runtime.sendMessage(
    {
      type: "BLOCK_DOMAIN",
      domain: domainToBlock,
      reason: "Reported & blocked from security alert page",
    },
    (resp) => {
      if (resp?.ok) {
        els.actionStatus.textContent = `"${domainToBlock}" has been added to your persistent blacklist.`;
        els.btnContinueRisk.classList.add("hidden");
        els.blacklistNotice.classList.remove("hidden");
      }
    }
  );
});

els.btnContinueRisk.addEventListener("click", () => {
  if (!targetUrl) return;
  chrome.runtime.sendMessage(
    { type: "ALLOW_ONCE_CONTINUE", url: targetUrl, tabId: tabIdParam },
    (resp) => {
      if (resp?.ok) {
        window.location.href = targetUrl;
      } else {
        els.actionStatus.textContent = resp?.error || "Cannot bypass a blacklisted domain.";
      }
    }
  );
});

init();
