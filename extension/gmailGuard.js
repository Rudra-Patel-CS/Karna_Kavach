/**
 * KarnaKavach Browser Shield — Gmail Email Guard (Content Script for mail.google.com)
 *
 * Privacy Guarantee:
 *   - Only inspects the currently opened email when visible in the DOM.
 *   - Never collects Gmail cookies, OAuth tokens, or inbox lists.
 *   - Runs local URL/sender/keyword heuristics by default; only calls KarnaKavach backend
 *     when the user explicitly clicks "Deep Scan (Backend)" or has consented in Options.
 */

(function () {
  if (window.__karnaKavachGmailInjected) return;
  window.__karnaKavachGmailInjected = true;

  let lastScannedKey = "";
  let scanTimer = null;

  function extractOpenEmail() {
    const bodyEl = document.querySelector(".a3s.aiL") || document.querySelector("[data-message-id] .a3s");
    if (!bodyEl) return null;

    const subjectEl = document.querySelector("h2.hP");
    const senderEl = document.querySelector("span.gD[email]") || document.querySelector(".gD");

    const subject = subjectEl ? subjectEl.textContent.trim() : "";
    const senderEmail = senderEl ? (senderEl.getAttribute("email") || "") : "";
    const senderName = senderEl ? (senderEl.getAttribute("name") || senderEl.textContent || "").trim() : "";
    const sender = senderEmail ? `${senderName} <${senderEmail}>`.trim() : senderName;
    const body = (bodyEl.innerText || bodyEl.textContent || "").trim().slice(0, 15000);

    const links = Array.from(bodyEl.querySelectorAll("a[href]"))
      .map((a) => a.getAttribute("href"))
      .filter((href) => href && (href.startsWith("http://") || href.startsWith("https://")))
      .slice(0, 10);

    if (!subject && !body) return null;
    return { sender, subject, body, links, bodyEl };
  }

  function getOrCreateBanner(anchorEl) {
    let bar = document.getElementById("karnakavach-gmail-shield-bar");
    if (bar && bar.isConnected) return bar;

    bar = document.createElement("div");
    bar.id = "karnakavach-gmail-shield-bar";
    bar.style.cssText = [
      "margin: 10px 0 14px 0",
      "padding: 12px 14px",
      "border-radius: 10px",
      "background: #070b14",
      "border: 1px solid #1e293b",
      "color: #f1f5f9",
      "font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      "font-size: 12px",
      "display: flex",
      "flex-direction: column",
      "gap: 8px",
      "box-shadow: 0 8px 24px rgba(0,0,0,0.35)",
    ].join(";");

    const parent = anchorEl.parentElement || anchorEl;
    parent.insertBefore(bar, anchorEl);
    return bar;
  }

  function renderBanner(bar, state) {
    bar.textContent = "";

    const topRow = document.createElement("div");
    topRow.style.cssText = "display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;";

    const left = document.createElement("div");
    left.style.cssText = "display:flex; align-items:center; gap:8px; flex-wrap:wrap;";

    const brand = document.createElement("span");
    brand.style.cssText = "font-weight:800; letter-spacing:0.08em; color:#efb35f; font-size:11px; text-transform:uppercase;";
    brand.textContent = "KarnaKavach Gmail Shield";

    const badge = document.createElement("span");
    const cls = state.classification || "Low Risk";
    const color = cls === "High Risk" ? "#ef4444" : cls === "Suspicious" ? "#f59e0b" : "#10b981";
    badge.style.cssText = `padding:2px 8px; border-radius:5px; font-weight:800; font-size:10px; text-transform:uppercase; background:${color}22; color:${color}; border:1px solid ${color}55;`;
    badge.textContent = state.loading
      ? "SCANNING..."
      : `${cls} (${state.riskScore ?? 0}/100)`;

    const source = document.createElement("span");
    source.style.cssText = "font-size:11px; color:#94a3b8;";
    source.textContent = state.source || "Local Gmail Heuristics";

    left.appendChild(brand);
    left.appendChild(badge);
    left.appendChild(source);

    const actions = document.createElement("div");
    actions.style.cssText = "display:flex; align-items:center; gap:6px;";

    const deepBtn = document.createElement("button");
    deepBtn.type = "button";
    deepBtn.textContent = state.loading ? "Scanning..." : "Deep Scan (Backend ML/AI)";
    deepBtn.disabled = Boolean(state.loading);
    deepBtn.style.cssText = "background:#121b30; color:#f1f5f9; border:1px solid #334155; border-radius:6px; padding:5px 10px; font-size:11px; font-weight:700; cursor:pointer;";
    deepBtn.addEventListener("click", () => runEmailScan(true));

    actions.appendChild(deepBtn);
    topRow.appendChild(left);
    topRow.appendChild(actions);
    bar.appendChild(topRow);

    if (Array.isArray(state.reasons) && state.reasons.length > 0) {
      const list = document.createElement("ul");
      list.style.cssText = "margin:0; padding-left:16px; color:#cbd5e1; font-size:11px; display:flex; flex-direction:column; gap:2px;";
      for (const r of state.reasons.slice(0, 4)) {
        const li = document.createElement("li");
        li.textContent = String(r);
        list.appendChild(li);
      }
      bar.appendChild(list);
    }

    if (state.error) {
      const errEl = document.createElement("div");
      errEl.style.cssText = "color:#fca5a5; font-size:11px;";
      errEl.textContent = state.error;
      bar.appendChild(errEl);
    }
  }

  function runEmailScan(useBackend = false) {
    const email = extractOpenEmail();
    if (!email) return;

    const bar = getOrCreateBanner(email.bodyEl);
    renderBanner(bar, { loading: true, source: useBackend ? "Contacting KarnaKavach Backend..." : "Local Heuristics" });

    try {
      chrome.runtime.sendMessage(
        {
          type: "SCAN_GMAIL_EMAIL",
          sender: email.sender,
          subject: email.subject,
          body: email.body,
          links: email.links,
          useBackend,
        },
        (resp) => {
          if (chrome.runtime.lastError || !resp || !resp.ok) {
            renderBanner(bar, {
              classification: "Low Risk",
              riskScore: 0,
              source: "Local Protection",
              error: resp?.error || "Could not scan email.",
            });
            return;
          }
          renderBanner(bar, resp.result);
        }
      );
    } catch {
      // Extension reloaded
    }
  }

  const observer = new MutationObserver(() => {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(() => {
      const email = extractOpenEmail();
      if (!email) return;
      const key = `${email.sender}|${email.subject}|${email.body.slice(0, 120)}`;
      if (key !== lastScannedKey) {
        lastScannedKey = key;
        runEmailScan(false);
      }
    }, 450);
  });

  observer.observe(document.body, { childList: true, subtree: true });
})();
