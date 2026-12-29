(() => {
  "use strict";
  const id = "G-X7LEBERN30";
  const key = "portfolio-analytics-choice-v1";
  const allowed = new Set(["/","/home/","/inventor/","/author/","/maker/","/panelist/","/presenter/"]);
  const privacySignal = navigator.globalPrivacyControl === true ||
    [navigator.doNotTrack, window.doNotTrack, navigator.msDoNotTrack].some(v => v === "1" || v === "yes");
  // Campaign landing codes, query strings, fragments and unknown routes remain excluded.
  const eligible = location.protocol === "https:" && location.hostname === "joewilliams.nyc" &&
    allowed.has(location.pathname) && !location.search && !location.hash && !privacySignal;
  let active = false;
  let choice = "";
  try { choice = localStorage.getItem(key) || ""; } catch {}
  const footer = document.querySelector("footer");
  if (!footer) return;
  const box = document.createElement("details");
  box.className = "portfolio-analytics-settings";
  const summary = document.createElement("summary");
  summary.textContent = "Privacy & optional analytics choices";
  const notice = document.createElement("p");
  notice.textContent = "Optional Google Analytics measures visits to public portfolio pages using cookies. No advertising, contact or form data. Google Analytics stays off unless you allow it. You can turn Google Analytics off here at any time. Existing Cloudflare Web Analytics runs separately.";
  const policy = document.createElement("a");
  policy.href = "https://policies.google.com/technologies/partner-sites";
  policy.rel = "noreferrer noopener";
  policy.textContent = "How Google processes analytics data";
  const controls = document.createElement("p");
  const yes = document.createElement("button");
  yes.type = "button";
  yes.textContent = "Allow analytics";
  const no = document.createElement("button");
  no.type = "button";
  no.textContent = "Keep analytics off";
  const status = document.createElement("p");
  status.setAttribute("role","status");
  controls.append(yes, " ", no);
  box.append(summary, notice, policy, controls, status);
  footer.append(box);
  const remember = value => { choice = value; try { localStorage.setItem(key,value); } catch {} };
  const clear = () => {
    for (const item of document.cookie.split(";")) {
      const name = item.split("=")[0].trim();
      if (name === "_ga" || name === "_ga_X7LEBERN30") document.cookie = name + "=; Max-Age=0; Path=/; Secure; SameSite=Lax";
    }
  };
  function update() {
    yes.disabled = !eligible || active;
    no.disabled = false;
    status.textContent = !eligible ? "Analytics disabled for this page or browser privacy preference." :
      active ? "Analytics is allowed." : "Analytics is off.";
  }
  function start() {
    if (active || !eligible) return;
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
  yes.addEventListener("click", () => { remember("yes"); start(); });
  no.addEventListener("click", () => {
    remember("no");
    window["ga-disable-" + id] = true;
    clear();
    if (active) { window.gtag("consent","update",{analytics_storage:"denied",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"}); location.reload(); }
    else update();
  });
  if (eligible && choice === "yes") start();
  else { if (privacySignal) window["ga-disable-" + id] = true; update(); }
})();