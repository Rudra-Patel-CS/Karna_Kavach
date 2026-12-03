/**
 * KarnaKavach Browser Shield — Credential Submission Guard (Content Script)
 *
 * Privacy Guarantee:
 *   - NEVER reads password input values
 *   - NEVER captures keystrokes
 *   - NEVER collects OTPs, cookies, or session tokens
 *   - NEVER uploads form values
 * Only inspects DOM structure (presence of <input type="password">) to warn users
 * on High-Risk sites or Organizational Identity Mismatch pages.
 *
 * Limitation Note:
 *   Content-script form protection is best-effort and cannot intercept every
 *   custom JavaScript-driven XHR/fetch submission or shadow-DOM obfuscation.
 */

(function () {
  if (window.__karnaKavachGuardInjected) return;
  window.__karnaKavachGuardInjected = true;

  let currentScan = null;
  let userOverrideGranted = false;
  let bannerElement = null;

  function hasPasswordInput() {
    return document.querySelectorAll('input[type="password"]').length > 0;
  }

  function removeBanner() {
    if (bannerElement && bannerElement.parentNode) {
      bannerElement.parentNode.removeChild(bannerElement);
      bannerElement = null;
    }
  }

  function showCredentialWarningBanner(scan) {
    if (bannerElement || userOverrideGranted) return;

    const host = document.createElement("div");
    host.id = "karnakavach-credential-guard-banner";
    host.setAttribute("role", "alert");
    host.style.cssText = [
      "position: fixed",
      "top: 16px",
      "right: 16px",
      "z-index: 2147483647",
      "max-width: 400px",
      "background: #0a0f1c",
      "color: #f8fafc",
      "border: 2px solid #ef4444",
      "border-radius: 12px",
      "padding: 16px",
      "box-shadow: 0 20px 40px rgba(0,0,0,0.6)",
      "font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      "font-size: 13px",
      "line-height: 1.45",
    ].join(";");

    const title = document.createElement("div");
    title.style.cssText = "font-weight: 800; color: #f87171; letter-spacing: 0.05em; text-transform: uppercase; margin-bottom: 6px; font-size: 12px;";
    title.textContent = "KarnaKavach Credential Submission Guard";

    const desc = document.createElement("div");
    desc.style.cssText = "color: #cbd5e1; margin-bottom: 12px;";
    const reasonText = scan.identityMismatch
      ? scan.identityMismatch.explanation
      : `This website (${scan.hostname}) is flagged as ${scan.classification} (Risk Score: ${scan.riskScore}/100) and contains a password input field.`;
    desc.textContent = reasonText;

    const actions = document.createElement("div");
    actions.style.cssText = "display: flex; gap: 8px; flex-wrap: wrap;";

    const leaveBtn = document.createElement("button");
    leaveBtn.type = "button";
    leaveBtn.textContent = "Leave Website";
    leaveBtn.style.cssText = "background: #ef4444; color: #fff; border: none; border-radius: 8px; padding: 8px 12px; font-weight: 700; cursor: pointer; font-size: 12px;";
    leaveBtn.addEventListener("click", () => {
      window.location.href = "about:blank";
    });

    const overrideBtn = document.createElement("button");
    overrideBtn.type = "button";
    overrideBtn.textContent = "I Understand, Allow Once";
    overrideBtn.style.cssText = "background: transparent; color: #94a3b8; border: 1px solid #334155; border-radius: 8px; padding: 8px 10px; font-weight: 600; cursor: pointer; font-size: 11px;";
    overrideBtn.addEventListener("click", () => {
      userOverrideGranted = true;
      removeBanner();
    });

    actions.appendChild(leaveBtn);
    actions.appendChild(overrideBtn);
    host.appendChild(title);
    host.appendChild(desc);
    host.appendChild(actions);

    document.documentElement.appendChild(host);
    bannerElement = host;
  }

  function inspectPage() {
    const pwdPresent = hasPasswordInput();
    try {
      chrome.runtime.sendMessage(
        {
          type: "GET_PAGE_STATUS",
          url: window.location.href,
          pageTitle: document.title || "",
          hasPasswordField: pwdPresent,
        },
        (resp) => {
          if (chrome.runtime.lastError || !resp || !resp.ok || !resp.protectionEnabled) {
            return;
          }
          currentScan = resp.scan;
          const isRisky =
            currentScan &&
            (currentScan.classification === "High Risk" || Boolean(currentScan.identityMismatch));

          if (pwdPresent && isRisky) {
            showCredentialWarningBanner(currentScan);
          }
        }
      );
    } catch {
      // Extension context may be invalidated during reload
    }
  }

  // Best-effort interception of ordinary HTML form submissions containing password inputs
  document.addEventListener(
    "submit",
    (event) => {
      if (userOverrideGranted || !currentScan) return;
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      const hasPwd = form.querySelector('input[type="password"]') !== null;
      const isRisky =
        currentScan.classification === "High Risk" || Boolean(currentScan.identityMismatch);

      if (hasPwd && isRisky) {
        event.preventDefault();
        event.stopPropagation();
        showCredentialWarningBanner(currentScan);
      }
    },
    true
  );

  // Initial check + lightweight DOM observer for dynamically injected login forms
  inspectPage();
  const observer = new MutationObserver(() => {
    if (!bannerElement && !userOverrideGranted && hasPasswordInput()) {
      inspectPage();
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();
