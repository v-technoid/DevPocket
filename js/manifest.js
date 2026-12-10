/* Single source of truth for every file DevPocket needs.
   - index.html loads this first, then the loader below adds the scripts in order.
   - sw.js imports this same file to know what to cache for offline use.
   To add a tool: create js/tools/<category>/<name>.js and add its path to TOOLS. */
(function (root) {
  "use strict";
  var VERSION = "3.3.0";

  var CSS = ["css/tokens.css", "css/base.css", "css/layout.css", "css/home.css", "css/tools.css", "css/landing.css"];
  var VENDOR = ["vendor/js-yaml.min.js", "vendor/qrcode.js"];
  var CORE = ["js/core/dp.js", "js/core/icons.js", "js/core/catalog.js", "js/core/ui.js"];
  var TOOLS = [
    /* Format & Convert */
    "js/tools/format/json.js", "js/tools/format/yaml.js", "js/tools/format/csv.js", "js/tools/format/ts.js",
    "js/tools/format/xml.js", "js/tools/format/sql.js", "js/tools/format/jsx.js", "js/tools/format/env.js",
    "js/tools/format/html.js", "js/tools/format/css.js", "js/tools/format/jsonpath.js", "js/tools/format/jsonschema.js",
    "js/tools/format/jsondiff.js", "js/tools/format/querystring.js", "js/tools/format/mdtable.js", "js/tools/format/curl.js",
    /* Encode & Decode */
    "js/tools/encode/base64.js", "js/tools/encode/url.js", "js/tools/encode/entities.js", "js/tools/encode/jwt.js",
    "js/tools/encode/escape.js", "js/tools/encode/img64.js", "js/tools/encode/hex.js", "js/tools/encode/bintext.js",
    "js/tools/encode/uniesc.js", "js/tools/encode/rot13.js", "js/tools/encode/morse.js", "js/tools/encode/punycode.js",
    /* Security */
    "js/tools/security/encrypt.js", "js/tools/security/keypair.js", "js/tools/security/jwtsign.js", "js/tools/security/totp.js",
    "js/tools/security/pwcheck.js", "js/tools/security/csp.js", "js/tools/security/apikey.js",
    /* Generate */
    "js/tools/generate/uuid.js", "js/tools/generate/password.js", "js/tools/generate/hash.js", "js/tools/generate/lorem.js",
    "js/tools/generate/fake.js", "js/tools/generate/qr.js", "js/tools/generate/placeholder.js", "js/tools/generate/gitignore.js",
    "js/tools/generate/random.js", "js/tools/generate/mockjson.js", "js/tools/generate/favicon.js", "js/tools/generate/commit.js",
    "js/tools/generate/license.js", "js/tools/generate/codeshot.js",
    /* Time & Date */
    "js/tools/time/timestamp.js", "js/tools/time/timezone.js", "js/tools/time/cron.js", "js/tools/time/datediff.js",
    "js/tools/time/duration.js", "js/tools/time/dateformat.js", "js/tools/time/focus.js",
    /* Text */
    "js/tools/text/diff.js", "js/tools/text/regex.js", "js/tools/text/case.js", "js/tools/text/counter.js",
    "js/tools/text/lines.js", "js/tools/text/markdown.js", "js/tools/text/unicode.js", "js/tools/text/slug.js",
    "js/tools/text/findreplace.js", "js/tools/text/wrap.js", "js/tools/text/scratchpad.js", "js/tools/text/listcompare.js",
    "js/tools/text/numwords.js",
    /* Design & Frontend */
    "js/tools/design/color.js", "js/tools/design/contrast.js", "js/tools/design/gradient.js", "js/tools/design/shadow.js",
    "js/tools/design/pxrem.js", "js/tools/design/aspect.js", "js/tools/design/svg.js", "js/tools/design/palette.js",
    "js/tools/design/easing.js", "js/tools/design/clamp.js", "js/tools/design/radius.js",
    /* Network & System */
    "js/tools/network/http.js", "js/tools/network/cidr.js", "js/tools/network/chmod.js", "js/tools/network/ua.js",
    "js/tools/network/base.js", "js/tools/network/semver.js", "js/tools/network/bytes.js", "js/tools/network/ipv6.js",
    "js/tools/network/headers.js", "js/tools/network/mime.js", "js/tools/network/ports.js",
    /* Reference (the shared cheat sheet renderer loads first) */
    "js/tools/reference/_cheatsheet.js", "js/tools/reference/git.js", "js/tools/reference/docker.js",
    "js/tools/reference/linux.js", "js/tools/reference/keycode.js", "js/tools/reference/kubectl.js",
    "js/tools/reference/vim.js", "js/tools/reference/sqlref.js", "js/tools/reference/npm.js", "js/tools/reference/ascii.js"
  ];
  var SHELL = ["js/core/home.js", "js/core/app.js", "js/core/landing.js", "js/core/router.js"];
  var ASSETS = ["index.html", "manifest.webmanifest", "assets/icon.svg", "js/manifest.js", "js/theme-boot.js", "js/insights.js",
    "assets/fonts/jetbrains-mono-latin-wght-normal.woff2", "assets/fonts/ibm-plex-sans-latin-400-normal.woff2",
    "assets/fonts/ibm-plex-sans-latin-500-normal.woff2", "assets/fonts/ibm-plex-sans-latin-600-normal.woff2"];

  var scripts = VENDOR.concat(CORE, TOOLS, SHELL);
  root.DP_FILES = { version: VERSION, css: CSS, scripts: scripts, all: ASSETS.concat(CSS, scripts) };

  /* In a page: fetch every script in parallel but run them in order (async = false), then boot.
     index.html is the only page, so there is one list. */
  if (typeof document !== "undefined" && document.currentScript) {
    var list = scripts;
    var failed = false;
    var fail = function (src) {
      if (failed) return; failed = true;
      var box = document.getElementById("view") || document.getElementById("loadError");
      if (box) box.innerHTML = '<div class="msg bad" style="border-radius:12px">Could not load ' + src + '. Open DevPocket from its folder, or serve the folder with any static server.</div>';
    };
    list.forEach(function (src, i) {
      var s = document.createElement("script");
      s.src = src; s.async = false;
      s.onerror = function () { fail(src); };
      if (i === list.length - 1) s.onload = function () { if (root.DP && root.DP.boot) root.DP.boot(); };
      document.body.appendChild(s);
    });
  }
})(typeof self !== "undefined" ? self : this);
