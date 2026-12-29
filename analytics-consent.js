(() => {
  "use strict";
  const id = "G-X7LEBERN30";
  const key = "portfolio-analytics-choice-v1";
  const allowed = new Set(["/","/home/","/inventor/","/author/","/maker/","/panelist/","/presenter/"]);
  const privacySignal = () => navigator.globalPrivacyControl === true ||
    [navigator.doNotTrack, window.doNotTrack, navigator.msDoNotTrack].some(v => v === "1" || v === "yes");
  // Campaign landing codes, query strings, fragments and unknown routes remain excluded.
  const eligible = () => location.protocol === "https:" && location.hostname === "joewilliams.nyc" &&
    allowed.has(location.pathname) && !location.search && !location.hash && !privacySignal();
  let active = false, pending = false, generation = 0, regionAllowed = false, storageAvailable = true;
  window["ga-disable-" + id] = true;
  let choice = "";
  try { choice = localStorage.getItem(key) || ""; localStorage.setItem(key, choice || "auto"); } catch { storageAvailable = false; }
  const footer = document.querySelector("footer");
  if (!footer) return;
  const box = document.createElement("details");
  box.className = "portfolio-analytics-settings";
  const summary = document.createElement("summary");
  summary.textContent = "Privacy & optional analytics choices";
  const notice = document.createElement("p");
  notice.textContent = "Google Analytics may measure visits automatically on public portfolio pages when US eligibility is verified, using cookies. No advertising, contact or form data. Other locations and unverified eligibility remain off. You can opt out or restore your preference here at any time; browser privacy signals are always honored. Existing Cloudflare Web Analytics runs separately.";
  const policy = document.createElement("a");
  policy.href = "https://policies.google.com/technologies/partner-sites";
  policy.rel = "noreferrer noopener";
  policy.textContent = "How Google processes analytics data";
  const controls = document.createElement("p");
  const yes = document.createElement("button");
  yes.type = "button";
  yes.textContent = "Restore analytics preference";
  const no = document.createElement("button");
  no.type = "button";
  no.textContent = "Turn off Google Analytics";
  const status = document.createElement("p");
  status.setAttribute("role","status");
  controls.append(yes, " ", no);
  box.append(summary, notice, policy, controls, status);
  footer.append(box);
  const remember = value => { choice = value; try { localStorage.setItem(key,value); } catch { storageAvailable = false; } };
  const clear = () => {
    for (const item of document.cookie.split(";")) {
      const name = item.split("=")[0].trim();
      if (name === "_ga" || name === "_ga_X7LEBERN30") document.cookie = name + "=; Max-Age=0; Path=/; Secure; SameSite=Lax";
    }
  };
  function update() {
    yes.disabled = !eligible() || !storageAvailable || choice !== "no";
    no.disabled = choice === "no";
    status.textContent = !eligible() ? "Analytics disabled for this page or browser privacy preference." :
      !storageAvailable ? "Analytics off: preference storage unavailable." :
      choice === "no" ? "Analytics is off by your preference." :
      active ? "Analytics is active." : pending ? "Checking eligibility; analytics is off." :
      "Analytics is off; US eligibility was not verified.";
  }
  function start() {
    if (active || !eligible() || choice === "no" || !storageAvailable || !regionAllowed) return;
    active = true;
    window["ga-disable-" + id] = false;
    window.dataLayer = window.dataLayer || [];
    function gtag(){window.dataLayer.push(arguments);}
    window.gtag = gtag;
    let ref = "";
    try { const url = new URL(document.referrer); if (url.origin !== location.origin && ["https:", "http:"].includes(url.protocol)) ref = url.origin + "/"; } catch {}
    gtag("consent","default",{analytics_storage:"denied",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
    gtag("consent","update",{analytics_storage:"granted",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
    gtag("js",new Date());
    gtag("config",id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,cookie_domain:"none",cookie_flags:"SameSite=Lax;Secure",cookie_expires:15552000,page_location:location.origin+location.pathname,page_referrer:ref});
    gtag("event","page_view",{send_to:id,page_location:location.origin+location.pathname,page_referrer:ref});
    const script = document.createElement("script");
    script.async = true;
    script.referrerPolicy = "no-referrer";
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
    document.head.append(script);
    update();
  }
  async function checkEligibility() {
    if (active || pending || !eligible() || choice === "no" || !storageAvailable) { update(); return; }
    const current = ++generation;
    pending = true;
    update();
    try {
      const response = await fetch("https://source.joewilliams.nyc/cdn-cgi/trace", {
        method: "GET", mode: "cors", credentials: "omit", redirect: "error", cache: "no-store", referrerPolicy: "no-referrer"
      });
      if (current !== generation) return;
      regionAllowed = false;
      if (response.status === 200 && response.redirected === false &&
          response.url === "https://source.joewilliams.nyc/cdn-cgi/trace" &&
          /^text\/plain(?:\s*;|\s*$)/i.test(response.headers.get("content-type") || "")) {
        // Use only the country field, never retain or forward other trace values.
        const countryLines = (await response.text()).split(/\r?\n/).filter(line => line.startsWith("loc="));
        if (current !== generation) return;
        regionAllowed = countryLines.length === 1 && /^loc=[A-Z]{2}$/.test(countryLines[0]) &&
          countryLines[0] === "loc=US";
      }
      pending = false;
      if (regionAllowed) start();
    } catch {
      if (current !== generation) return;
      pending = false;
      regionAllowed = false;
    }
    update();
  }
  yes.addEventListener("click", () => { remember("yes"); checkEligibility(); });
  no.addEventListener("click", () => {
    remember("no");
    generation++;
    pending = false;
    regionAllowed = false;
    window["ga-disable-" + id] = true;
    clear();
    if (active) { window.gtag("consent","update",{analytics_storage:"denied",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"}); if (storageAvailable) location.reload(); else update(); }
    else update();
  });
  // Synchronize withdrawal across already-open pages from the same host.
  window.addEventListener("storage", event => {
    if (event.key !== key || event.newValue !== "no") return;
    choice = "no";
    generation++;
    pending = false;
    regionAllowed = false;
    window["ga-disable-" + id] = true;
    clear();
    if (active) location.reload();
    else update();
  });
  update();
  if (eligible() && choice !== "no" && storageAvailable) checkEligibility();
})();