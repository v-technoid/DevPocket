# How DevPocket is built

## Goals that shape the design

1. **Zero network for your data.** Every byte the app needs ships in this folder. No CDN, no API. On the live Vercel site, `js/insights.js` adds cookieless page view counts and speed metrics; it never sees tool input and does nothing when opened from disk.
2. **No build step.** Plain HTML, CSS and JavaScript. Open the folder and it runs, even from `file://`.
3. **One file per tool.** Adding or removing a tool never touches another tool.
4. **One list of files.** `js/manifest.js` is the only place that lists what to load and what to cache.

## Folder layout

```
devpocket/
├── index.html              The only page: landing view (hero, why, when, how, tools, FAQ) and toolbox view
├── sw.js                   Service worker, caches everything for offline use
├── vercel.json             Hosting config: security headers, cache rules, old link redirects
├── sitemap.xml, robots.txt For Google Search Console
├── .vercelignore           Files left out of the deploy (docs, scripts, README)
├── manifest.webmanifest    Lets browsers install it as an app
├── assets/
│   ├── icon.svg            App icon
│   └── fonts/              JetBrains Mono and IBM Plex Sans (woff2)
├── css/
│   ├── tokens.css          Colours, fonts, radii, light and dark themes, category hues
│   ├── base.css            Elements, buttons, form controls, pills
│   ├── layout.css          App shell, sidebar, palette, toast, mobile drawer
│   ├── home.css            Hero and live demo, smart paste, tabs, tool grid
│   ├── landing.css         Landing page sections, FAQ, call to action
│   └── tools.css           Tool screens and every tool widget
├── js/
│   ├── theme-boot.js       Applies the saved theme before first paint (in <head>)
│   ├── insights.js         Vercel Web Analytics, Speed Insights and Microsoft Clarity (live site only)
│   ├── manifest.js         File list and script loader for both pages (shared with sw.js)
│   ├── core/
│   │   ├── dp.js           Namespace, registry, helpers (storage, clipboard, encoding, colour, diff, MD5)
│   │   ├── icons.js        Generated SVG icon set
│   │   ├── catalog.js      The 9 categories, in display order
│   │   ├── ui.js           Builds "input → output" tools from a description
│   │   ├── home.js         Toolbox home: smart paste, category tabs, tool grid
│   │   ├── app.js          Toolbox: sidebar, tool screens, pins, history, palette, shortcuts, theme
│   │   ├── landing.js      Landing view: hero demo, glyph field, try box, tool buttons
│   │   └── router.js       Switches between the two views and handles every #link and the back button
│   └── tools/
│       ├── format/         json, yaml, csv, ts, xml, sql, jsx, env, html, css, jsonpath,
│       │                   jsonschema, jsondiff, querystring, mdtable, curl
│       ├── encode/         base64, url, entities, jwt, escape, img64, hex, bintext, uniesc,
│       │                   rot13, morse, punycode
│       ├── security/       encrypt, keypair, jwtsign, totp, pwcheck, csp, apikey
│       ├── generate/       uuid, password, hash, lorem, fake, qr, placeholder, gitignore,
│       │                   random, mockjson, favicon, commit, license, codeshot
│       ├── time/           timestamp, timezone, cron, datediff, duration, dateformat, focus
│       ├── text/           diff, regex, case, counter, lines, markdown, unicode, slug,
│       │                   findreplace, wrap, scratchpad, listcompare, numwords
│       ├── design/         color, contrast, gradient, shadow, pxrem, aspect, svg, palette,
│       │                   easing, clamp, radius
│       ├── network/        http, cidr, chmod, ua, base, semver, bytes, ipv6, headers, mime, ports
│       └── reference/      _cheatsheet (shared renderer), git, docker, linux, keycode,
│                           kubectl, vim, sqlref, npm, ascii
├── scripts/build-icons.js  Rebuilds js/core/icons.js from the Lucide icon package
├── scripts/build-og.js     Renders scripts/og-image.html to assets/og-image.png (link preview image)
├── vendor/                 js-yaml and qrcode-generator, unmodified
└── docs/ARCHITECTURE.md    This file
```

## Load order and views

`index.html` is the only page. It loads `js/manifest.js`, which fetches every script in parallel and runs them in order (`async = false`): vendor libraries, the core, all 100 tools, then `home.js`, `app.js`, `landing.js` and `router.js`. When the last one loads it calls `DP.boot()`.

The page holds two views, `#landingView` and `#appView`. `router.js` shows one at a time based on the part of the address after `#`:

- nothing, `#welcome`, or a section (`#why`, `#when`, `#how`, `#try`, `#tools`, `#faq`): the landing view, scrolled to that section
- `#home`, a category (`#c-format`) or a tool (`#jwt`): the toolbox view

The router catches every click on a `#` link itself and adds a history entry, instead of leaving it to the browser. That keeps links and the back button working the same way from disk, on any host, and inside sandboxed frames such as embedded previews. The toolbox starts the first time it is shown, so the landing view opens fast.

The try box on the landing view hands its text over by saving it as that tool's draft, so the tool opens already filled in.

## Adding a tool

1. Create `js/tools/<category>/<name>.js`.
2. Add its path to the `TOOLS` list in `js/manifest.js`.
3. Pick an icon. Icons come from Lucide: add a key to the map in `scripts/build-icons.js`, then run it to regenerate `js/core/icons.js`.

Most tools only describe what they need. `DP.ui.transform` builds the screen:

```js
DP.register({
  id: "reverse", cat: "text", icon: "lines", name: "Reverse Text",
  desc: "Reverse the characters in any text.",
  keywords: "reverse backwards mirror",
  explain: "<p>Plain words about what it is and when to use it.</p>",
  example: "Hello, DevPocket",
  detect: (s) => null,                          // optional: smart paste scoring
  transform: {
    input: { label: "Text", placeholder: "Type here" },
    options: [{ id: "words", type: "check", label: "Reverse word order instead", value: false }],
    run(src, o) {
      const out = o.words ? src.split(/\s+/).reverse().join(" ") : Array.from(src).reverse().join("");
      return { out, meta: out.length + " characters" };
    }
  }
});
```

`run` can return any mix of `out` (text), `lang: "json"` (syntax colours), `rows` (copyable label and value rows), `html` (extra content), `msg` (`{t: "ok" | "warn" | "bad" | "info", text}`), `meta`, `pills` and `copy`. It may also return a Promise.

Tools that need a custom layout use `mount(body, api)` instead, and return `{ run, set, get, copy, focus, clear }`. Call `api.remember(value)` to save history and drafts (set `input.private: true` on transform tools that take passwords or secrets, so nothing is saved), and `api.onLeave(fn)` to stop timers when the user navigates away.

## Smart paste

Every tool can export `detect(text)` returning `{ score, why, sub, value }`. `DP.detect` asks all tools and opens the highest score. Scores above 90 mean "certain" (a JWT, a UUID), 60 to 80 mean "likely" (YAML, CSV).

## Storage

Everything is `localStorage` under the `devpocket.` prefix, wrapped so it never throws:
`theme`, `pins`, `last`, `collapsed`, `opt.<tool>` (options), `draft.<tool>` (last input), `hist.<tool>` (last 10 inputs).
The palette action "Clear all history and drafts" removes the last two.

## Design system

- **Type:** JetBrains Mono for display and data, IBM Plex Sans for prose.
- **Colour:** a cool neutral base with one burnt orange accent. Each category owns a hue used only on its icon tiles, set by `[data-cat]` in `tokens.css`, so any element inside a category can use `var(--c)` and `var(--c-soft)`.
- **Themes:** every colour is a token with light and dark values. The app follows the system theme until the user picks one.
- **Motion:** one orchestrated moment on the hero (typing demo, staggered entrance, floating glyph canvas). Everything respects `prefers-reduced-motion`.
