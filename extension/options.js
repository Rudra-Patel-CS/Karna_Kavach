import {
  getSettings,
  saveSettings,
  getBlacklist,
  saveBlacklist,
  getWhitelist,
  saveWhitelist,
  getTrustProfiles,
  saveTrustProfiles,
} from "./utils/storage.js";
import {
  addToBlacklist,
  removeFromBlacklist,
  addToWhitelist,
  removeFromWhitelist,
  syncDynamicBlockRules,
} from "./utils/blocklist.js";
import { isAllowedBackendOrigin } from "./utils/apiClient.js";

const els = {
  trustForm: document.getElementById("trustForm"),
  tgCategory: document.getElementById("tgCategory"),
  tgOrg: document.getElementById("tgOrg"),
  tgDomains: document.getElementById("tgDomains"),
  tgKeywords: document.getElementById("tgKeywords"),
  trustList: document.getElementById("trustList"),

  blacklistForm: document.getElementById("blacklistForm"),
  blDomain: document.getElementById("blDomain"),
  blReason: document.getElementById("blReason"),
  blacklistItems: document.getElementById("blacklistItems"),
  btnExportBlacklist: document.getElementById("btnExportBlacklist"),
  importBlacklistFile: document.getElementById("importBlacklistFile"),

  whitelistForm: document.getElementById("whitelistForm"),
  wlDomain: document.getElementById("wlDomain"),
  wlNote: document.getElementById("wlNote"),
  whitelistItems: document.getElementById("whitelistItems"),
  btnExportWhitelist: document.getElementById("btnExportWhitelist"),
  importWhitelistFile: document.getElementById("importWhitelistFile"),

  settingsForm: document.getElementById("settingsForm"),
  setProtectionEnabled: document.getElementById("setProtectionEnabled"),
  setAutoRedirect: document.getElementById("setAutoRedirect"),
  setBackendConsent: document.getElementById("setBackendConsent"),
  setRecordAll: document.getElementById("setRecordAll"),
  setBackendUrl: document.getElementById("setBackendUrl"),
  setHistoryLimit: document.getElementById("setHistoryLimit"),
  settingsSavedMsg: document.getElementById("settingsSavedMsg"),
};

function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function renderTrustProfiles() {
  const profiles = await getTrustProfiles();
  els.trustList.textContent = "";
  if (profiles.length === 0) {
    const p = document.createElement("p");
    p.className = "empty-msg";
    p.textContent = "No Trust Guard profiles configured.";
    els.trustList.appendChild(p);
    return;
  }

  for (const profile of profiles) {
    const row = document.createElement("div");
    row.className = "list-item";

    const info = document.createElement("div");
    const title = document.createElement("div");
    title.className = "item-title";
    title.textContent = `[${profile.category}] ${profile.organization}`;
    const sub = document.createElement("div");
    sub.className = "item-sub";
    sub.textContent = `Domains: ${(profile.officialDomains || []).join(", ")} | Keywords: ${(profile.keywords || []).join(", ")}`;
    info.appendChild(title);
    info.appendChild(sub);

    const actions = document.createElement("div");
    actions.className = "item-actions";

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = profile.enabled ? "btn btn-success" : "btn btn-ghost";
    toggleBtn.textContent = profile.enabled ? "Enabled" : "Disabled";
    toggleBtn.addEventListener("click", async () => {
      const updated = profiles.map((p) =>
        p.id === profile.id ? { ...p, enabled: !p.enabled } : p
      );
      await saveTrustProfiles(updated);
      await renderTrustProfiles();
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-danger";
    delBtn.textContent = "Remove";
    delBtn.addEventListener("click", async () => {
      const updated = profiles.filter((p) => p.id !== profile.id);
      await saveTrustProfiles(updated);
      await renderTrustProfiles();
    });

    actions.appendChild(toggleBtn);
    actions.appendChild(delBtn);
    row.appendChild(info);
    row.appendChild(actions);
    els.trustList.appendChild(row);
  }
}

async function renderBlacklist() {
  const list = await getBlacklist();
  els.blacklistItems.textContent = "";
  if (list.length === 0) {
    const p = document.createElement("p");
    p.className = "empty-msg";
    p.textContent = "No domains blacklisted yet.";
    els.blacklistItems.appendChild(p);
    return;
  }

  for (const item of list) {
    const row = document.createElement("div");
    row.className = "list-item";

    const info = document.createElement("div");
    const title = document.createElement("div");
    title.className = "item-title";
    title.textContent = item.domain;
    const sub = document.createElement("div");
    sub.className = "item-sub";
    sub.textContent = `${item.reason || "Blocked"} • Added ${new Date(item.addedAt).toLocaleString()}`;
    info.appendChild(title);
    info.appendChild(sub);

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-ghost";
    delBtn.textContent = "Unblock";
    delBtn.addEventListener("click", async () => {
      await removeFromBlacklist(item.domain);
      await renderBlacklist();
    });

    row.appendChild(info);
    row.appendChild(delBtn);
    els.blacklistItems.appendChild(row);
  }
}

async function renderWhitelist() {
  const list = await getWhitelist();
  els.whitelistItems.textContent = "";
  if (list.length === 0) {
    const p = document.createElement("p");
    p.className = "empty-msg";
    p.textContent = "No custom trusted domains added yet.";
    els.whitelistItems.appendChild(p);
    return;
  }

  for (const item of list) {
    const row = document.createElement("div");
    row.className = "list-item";

    const info = document.createElement("div");
    const title = document.createElement("div");
    title.className = "item-title";
    title.textContent = item.domain;
    const sub = document.createElement("div");
    sub.className = "item-sub";
    sub.textContent = `${item.note || "Trusted"} • Added ${new Date(item.addedAt).toLocaleString()}`;
    info.appendChild(title);
    info.appendChild(sub);

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-ghost";
    delBtn.textContent = "Remove";
    delBtn.addEventListener("click", async () => {
      await removeFromWhitelist(item.domain);
      await renderWhitelist();
    });

    row.appendChild(info);
    row.appendChild(delBtn);
    els.whitelistItems.appendChild(row);
  }
}

async function renderSettings() {
  const s = await getSettings();
  els.setProtectionEnabled.checked = Boolean(s.protectionEnabled);
  els.setAutoRedirect.checked = Boolean(s.autoBlockHighRiskRedirect);
  els.setBackendConsent.checked = Boolean(s.backendConsent);
  els.setRecordAll.checked = Boolean(s.recordAllScans);
  els.setBackendUrl.value = s.backendUrl || "http://localhost:3000";
  els.setHistoryLimit.value = String(s.historyLimit || 200);
}

els.trustForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const org = els.tgOrg.value.trim();
  const domains = els.tgDomains.value.split(",").map((d) => d.trim()).filter(Boolean);
  const keywords = els.tgKeywords.value.split(",").map((k) => k.trim()).filter(Boolean);
  if (!org || domains.length === 0) return;

  const profiles = await getTrustProfiles();
  profiles.unshift({
    id: `profile_${Date.now()}`,
    category: els.tgCategory.value,
    organization: org,
    officialDomains: domains,
    loginDomains: domains,
    keywords,
    enabled: true,
  });
  await saveTrustProfiles(profiles);
  els.trustForm.reset();
  await renderTrustProfiles();
});

els.blacklistForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const domain = els.blDomain.value.trim();
  if (!domain) return;
  await addToBlacklist(domain, els.blReason.value.trim() || "Manually added in Options");
  els.blacklistForm.reset();
  await renderBlacklist();
});

els.whitelistForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const domain = els.wlDomain.value.trim();
  if (!domain) return;
  await addToWhitelist(domain, els.wlNote.value.trim() || "Manually added in Options");
  els.whitelistForm.reset();
  await renderWhitelist();
});

els.btnExportBlacklist.addEventListener("click", async () => {
  downloadJson("karnakavach_blacklist.json", await getBlacklist());
});

els.importBlacklistFile.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const imported = JSON.parse(await file.text());
    if (Array.isArray(imported)) {
      const current = await getBlacklist();
      const map = new Map(current.map((x) => [x.domain, x]));
      for (const item of imported) {
        if (item?.domain) map.set(String(item.domain).toLowerCase(), item);
      }
      await saveBlacklist(Array.from(map.values()));
      await syncDynamicBlockRules();
      await renderBlacklist();
    }
  } catch { /* ignore invalid json */ }
});

els.btnExportWhitelist.addEventListener("click", async () => {
  downloadJson("karnakavach_whitelist.json", await getWhitelist());
});

els.importWhitelistFile.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const imported = JSON.parse(await file.text());
    if (Array.isArray(imported)) {
      const current = await getWhitelist();
      const map = new Map(current.map((x) => [x.domain, x]));
      for (const item of imported) {
        if (item?.domain) map.set(String(item.domain).toLowerCase(), item);
      }
      await saveWhitelist(Array.from(map.values()));
      await renderWhitelist();
    }
  } catch { /* ignore invalid json */ }
});

els.settingsForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const url = els.setBackendUrl.value.trim() || "http://localhost:3000";
  if (!isAllowedBackendOrigin(url)) {
    els.settingsSavedMsg.textContent = "Backend URL must use HTTPS (or http://localhost for local dev).";
    return;
  }
  await saveSettings({
    protectionEnabled: els.setProtectionEnabled.checked,
    autoBlockHighRiskRedirect: els.setAutoRedirect.checked,
    backendConsent: els.setBackendConsent.checked,
    recordAllScans: els.setRecordAll.checked,
    backendUrl: url,
    historyLimit: Math.max(10, Math.min(1000, Number(els.setHistoryLimit.value) || 200)),
  });
  await syncDynamicBlockRules();
  els.settingsSavedMsg.textContent = "Settings saved & rules synced!";
  setTimeout(() => { els.settingsSavedMsg.textContent = ""; }, 3000);
});

Promise.all([renderTrustProfiles(), renderBlacklist(), renderWhitelist(), renderSettings()]);
