/* Vercel Web Analytics (page views) and Speed Insights (loading speed), loaded only on the live site.
   What gets sent: the page address below, the referrer, country and device type. No cookies.
   Nothing you type or paste into a tool is ever part of it.

   The page is one document with #routes, so automatic tracking is off and js/core/router.js reports
   each view itself as a readable path:
     landing  /            toolbox  /home
     category /c/format    tool     /tools/jwt
   Opened from disk, on localhost or on another host, nothing loads and nothing is sent. */
(function () {
  "use strict";
  var w = window;
  w.va = w.va || function () { (w.vaq = w.vaq || []).push(arguments); };
  w.si = w.si || function () { (w.siq = w.siq || []).push(arguments); };

  var host = location.hostname;
  var live = location.protocol === "https:" && host !== "localhost" && host !== "127.0.0.1";
  var dnt = navigator.doNotTrack === "1" || w.doNotTrack === "1" || navigator.globalPrivacyControl === true;
  var speed = null;

  function add(src, data) {
    var s = document.createElement("script");
    s.defer = true; s.src = src;
    for (var k in data) s.dataset[k] = data[k];
    document.head.appendChild(s);
    return s;
  }
  if (live) {
    if (!dnt) add("/_vercel/insights/script.js", { disableAutoTrack: "1", sdkn: "devpocket-html" });
    speed = add("/_vercel/speed-insights/script.js", { route: "/" });
  }

  /* Called by the router whenever the view changes. */
  w.dpInsights = {
    page: function (path, route) {
      if (!live) return;
      if (!dnt) w.va("pageview", { route: route, path: path });
      if (speed) speed.dataset.route = route;
    }
  };
})();
