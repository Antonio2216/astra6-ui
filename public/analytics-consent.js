"use strict";
(function () {
  const key = "astra-analytics-consent";
  let loaded = false;
  function loadAnalytics() {
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function gtag(){ window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtm.js?id=GTM-5RN42PJ8";
    document.head.appendChild(script);
  }
  let choice = "";
  try { choice = localStorage.getItem(key) || ""; } catch {}
  if (choice === "accepted") { loadAnalytics(); return; }
  if (choice === "rejected") return;
  const banner = document.createElement("section");
  banner.setAttribute("aria-label", "Consenso cookie");
  banner.style.cssText = "position:fixed;z-index:20;left:14px;right:14px;bottom:14px;max-width:720px;margin:auto;border:1px solid #8794db66;border-radius:18px;padding:16px;background:#0d1433f2;color:#f4f4ff;font-family:system-ui,sans-serif;box-shadow:0 18px 55px #0009";
  banner.innerHTML = '<p style="margin:0 0 13px;line-height:1.5;color:#c3cdf5"><strong style="color:#fff">Cookie di misurazione</strong><br>ASTRA usa Google Analytics solo se accetti, per contare le visite. Se rifiuti, Analytics non viene caricato.</p><div style="display:flex;gap:10px;flex-wrap:wrap"><button id="astra-cookie-reject" type="button" style="flex:1 1 150px;border:1px solid #8794db66;border-radius:13px;padding:12px;background:#26345f;color:#fff;font:inherit;font-weight:700">Rifiuta</button><button id="astra-cookie-accept" type="button" style="flex:1 1 150px;border:0;border-radius:13px;padding:12px;background:linear-gradient(135deg,#7568ed,#426bd2);color:#fff;font:inherit;font-weight:700">Accetta</button></div>';
  document.body.appendChild(banner);
  function choose(value) {
    try { localStorage.setItem(key, value); } catch {}
    banner.remove();
    if (value === "accepted") loadAnalytics();
  }
  banner.querySelector("#astra-cookie-accept").addEventListener("click", () => choose("accepted"));
  banner.querySelector("#astra-cookie-reject").addEventListener("click", () => choose("rejected"));
})();
