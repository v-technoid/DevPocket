/* Analytics, loaded only on the live site:
     Vercel Web Analytics   page views: the page address below, referrer, country, device type
     Vercel Speed Insights  loading speed (Core Web Vitals)
     Microsoft Clarity      anonymous heatmaps and session replays of clicks and scrolling
   No cookies: Clarity runs in its no consent mode (consentv2 denied), so it sets none.
   Nothing you type or paste is ever sent: Clarity masks every input box, and index.html marks the
   whole toolbox and the try box with data-clarity-mask, so tool input and output show as blocks.
   Browsers that send Do Not Track or Global Privacy Control get no page views and no Clarity.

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
  var CLARITY_ID = "zq8pum5f57";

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
    if (!dnt) {
      w.clarity = w.clarity || function () { (w.clarity.q = w.clarity.q || []).push(arguments); };
      w.clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "denied" });
      var c = document.createElement("script");
      c.async = true; c.src = "https://www.clarity.ms/tag/" + CLARITY_ID;
      document.head.appendChild(c);
    }
  }

  /* Called by the router whenever the view changes. */
  w.dpInsights = {
    page: function (path, route) {
      if (!live) return;
      if (!dnt) w.va("pageview", { route: route, path: path });
      if (speed) speed.dataset.route = route;
      if (!dnt && w.clarity) w.clarity("set", "view", path);
    }
  };
})();
