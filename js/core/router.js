/* Router for index.html, the only page. It holds two views:
     landing  (no hash, #welcome, or a section: #why #when #how #try #tools #faq)
     toolbox  (#home, a category like #c-format, or a tool like #jwt)
   Every in-page link is handled here in JavaScript instead of relying on the browser's
   own anchor jumping, so it behaves the same from disk, on a web host or inside an embedded frame. */
(function () {
  "use strict";
  const $ = DP.u.$;
  const SECTIONS = ["why", "when", "how", "try", "tools", "faq"];
  let current = null, appStarted = false;

  const isLanding = (h) => h === "" || h === "welcome" || h === "top" || SECTIONS.includes(h);
  const hashNow = () => (location.hash || "").replace(/^#/, "");

  /* A readable path for analytics: /, /home, /c/format, /tools/jwt (sections of the landing count as /). */
  let lastPath = null;
  function report(h, land) {
    let path = "/", route = "/";
    if (!land) {
      if (DP.byId(h)) { path = "/tools/" + h; route = "/tools/[tool]"; }
      else if (/^c-/.test(h) && DP.catById(h.slice(2))) { path = "/c/" + h.slice(2); route = "/c/[category]"; }
      else { path = "/home"; route = "/home"; }
    }
    if (path === lastPath) return;
    lastPath = path;
    try { window.dpInsights && window.dpInsights.page(path, route); } catch (e) {}
  }
  DP.report = report;

  function render(h) {
    const land = isLanding(h), switched = current === null || isLanding(current) !== land;
    current = h;
    document.body.classList.toggle("landing", land);
    $("#landingView").hidden = !land;
    $("#appView").hidden = land;
    if (land) {
      const el = SECTIONS.includes(h) ? document.getElementById(h) : null;
      if (el) {
        // scroll after the view is painted, so positions are real
        requestAnimationFrame(() => el.scrollIntoView({ behavior: switched ? "instant" : "smooth", block: "start" }));
        if (h === "faq") { const first = $("#faq details"); if (first) first.open = true; }
      } else window.scrollTo({ top: 0, behavior: switched ? "instant" : "smooth" });
    } else {
      if (!appStarted) { appStarted = true; try { DP.appBoot(); } catch (e) { console.error(e); DP.app.home(); } }
      else if (DP.byId(h)) DP.app.open(h);
      else if (/^c-/.test(h) && DP.catById(h.slice(2))) DP.app.home(h.slice(2));
      else DP.app.home();
      if (switched) window.scrollTo({ top: 0, behavior: "instant" });
    }
    report(h, land);
  }

  /* Go somewhere and add a history entry, so the back button works. */
  function go(h) {
    try { history.pushState(null, "", h ? "#" + h : location.pathname + location.search); } catch (e) {}
    render(h);
  }
  DP.go = go;

  // Bubbling listener on the document: a link's own click handler (for example the try box
  // saving your text for the tool) always runs first.
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    go(a.getAttribute("href").slice(1));
  });
  addEventListener("popstate", () => render(hashNow()));
  addEventListener("hashchange", () => { if (hashNow() !== current) render(hashNow()); });

  DP.boot = function () {
    DP.landingBoot();
    render(hashNow());
    const sw = DP.u.sw();
    if (sw && !appStarted) sw.register("sw.js").catch(() => {});
  };
})();
