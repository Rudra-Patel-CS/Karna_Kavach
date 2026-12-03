import { getHistory, deleteHistoryEntry, clearHistory } from "./utils/storage.js";

const els = {
  searchInput: document.getElementById("searchInput"),
  riskFilter: document.getElementById("riskFilter"),
  btnExportCsv: document.getElementById("btnExportCsv"),
  btnExportJson: document.getElementById("btnExportJson"),
  btnClearAll: document.getElementById("btnClearAll"),
  historyList: document.getElementById("historyList"),
};

let allRecords = [];

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function renderList() {
  const query = els.searchInput.value.trim().toLowerCase();
  const level = els.riskFilter.value;

  const filtered = allRecords.filter((item) => {
    if (level !== "ALL" && item.classification !== level) return false;
    if (!query) return true;
    const hostMatch = String(item.hostname || "").toLowerCase().includes(query);
    const indMatch = (item.indicators || []).some((i) =>
      String(i.name || "").toLowerCase().includes(query)
    );
    return hostMatch || indMatch;
  });

  els.historyList.textContent = "";
  if (filtered.length === 0) {
    const div = document.createElement("div");
    div.className = "empty";
    div.textContent = "No matching threat history records found.";
    els.historyList.appendChild(div);
    return;
  }

  for (const item of filtered) {
    const card = document.createElement("div");
    card.className = "history-card";

    const top = document.createElement("div");
    top.className = "card-top";

    const host = document.createElement("div");
    host.className = "host";
    host.textContent = item.hostname || item.url || "Unknown";

    const badges = document.createElement("div");
    badges.className = "badges";

    const badge = document.createElement("span");
    badge.className = "badge " + (item.classification === "High Risk" ? "high" : item.classification === "Suspicious" ? "suspicious" : "low");
    badge.textContent = `${item.classification} (${item.riskScore}/100)`;

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-ghost";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", async () => {
      allRecords = await deleteHistoryEntry(item.id);
      renderList();
    });

    badges.appendChild(badge);
    badges.appendChild(delBtn);
    top.appendChild(host);
    top.appendChild(badges);

    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = `${new Date(item.timestamp).toLocaleString()} • Source: ${item.source} • Action: ${item.actionTaken}`;

    card.appendChild(top);
    card.appendChild(meta);

    if (Array.isArray(item.indicators) && item.indicators.length > 0) {
      const indWrap = document.createElement("div");
      indWrap.className = "indicators";
      for (const ind of item.indicators) {
        const indEl = document.createElement("div");
        indEl.className = "ind-item";
        indEl.textContent = `[${String(ind.severity || "").toUpperCase()}] ${ind.name}: ${ind.explanation}`;
        indWrap.appendChild(indEl);
      }
      card.appendChild(indWrap);
    }

    els.historyList.appendChild(card);
  }
}

async function init() {
  allRecords = await getHistory();
  renderList();
}

els.searchInput.addEventListener("input", renderList);
els.riskFilter.addEventListener("change", renderList);

els.btnExportJson.addEventListener("click", () => {
  downloadFile("karnakavach_shield_history.json", JSON.stringify(allRecords, null, 2), "application/json");
});

els.btnExportCsv.addEventListener("click", () => {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = ["timestamp,hostname,riskScore,classification,source,actionTaken,indicators"];
  for (const r of allRecords) {
    const inds = (r.indicators || []).map((i) => i.name).join("; ");
    rows.push([esc(r.timestamp), esc(r.hostname), r.riskScore, esc(r.classification), esc(r.source), esc(r.actionTaken), esc(inds)].join(","));
  }
  downloadFile("karnakavach_shield_history.csv", rows.join("\n"), "text/csv");
});

els.btnClearAll.addEventListener("click", async () => {
  allRecords = await clearHistory();
  renderList();
});

init();
