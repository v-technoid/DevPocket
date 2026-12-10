# DevPocket

100 developer tools that run entirely in your browser and keep working with no internet.
No server, no accounts, no cookies. Your tokens, logs and configs never leave your machine.
The live site uses Vercel Web Analytics, Vercel Speed Insights and Microsoft Clarity (see below), all without cookies; tool input is never sent.

## Run it

Any of these work:

- **Double click `index.html`.** It is the only page. It opens on the landing page, and "Open the toolbox" switches to the tools in the same page. Everything works straight from disk.
- **Serve the folder** to get full offline install (service worker and "Install app"):
  ```bash
  npx serve .          # or
  python3 -m http.server 8080
  ```
- **Host it for free** on GitHub Pages, Netlify or Cloudflare Pages. Upload the folder as is. There is no build step.

After the first visit over http or https, the service worker keeps a copy of every file, so the app opens and works with no internet.

## Tools by category

| Category | Tools |
| --- | --- |
| Format & Convert (16) | JSON Formatter, JSON ⇄ YAML, JSON ⇄ CSV, JSON → TypeScript, XML Formatter, SQL Formatter, HTML → JSX, .env ⇄ JSON, HTML Formatter, CSS Formatter, JSONPath Tester, JSON Schema Validator, JSON Compare, Query String ⇄ JSON, Markdown Table, cURL to Code |
| Encode & Decode (12) | Base64, URL Encoder, HTML Entities, JWT Decoder, String Escape, Image to Base64, Hex ⇄ Text, Text ⇄ Binary, Unicode Escape, ROT13 & Caesar, Morse Code, Punycode & IDN |
| Security (7) | Text Encryptor, Key Pair Generator, JWT Builder, TOTP Codes, Password Checker, CSP Builder, Secret Generator |
| Generate (14) | UUID Generator, Password Generator, Hash Generator, Lorem Ipsum, Fake Data, QR Code, Placeholder Image, .gitignore Builder, Random Picker, Mock JSON, Favicon Generator, Commit Message, License Picker, Code Screenshot |
| Time & Date (7) | Timestamp Converter, Time Zone Converter, Cron Explainer, Date Calculator, Duration Converter, Date Format Tester, Focus Timer |
| Text (13) | Diff Checker, Regex Tester, Case Converter, Word Counter, Line Tools, Markdown Preview, Unicode Inspector, Slug Generator, Find & Replace, Text Wrap, Scratchpad, List Compare, Number to Words |
| Design & Frontend (11) | Colour Converter, Contrast Checker, Gradient Builder, Box Shadow, px ⇄ rem, Aspect Ratio, SVG Optimizer, Palette Generator, Easing Editor, Fluid Size (clamp), Border Radius |
| Network & System (11) | HTTP Status Codes, Subnet Calculator, chmod Calculator, User Agent Parser, Number Base Converter, Semver Checker, Data Size Converter, IPv6 Tool, HTTP Headers, MIME Types, Port Numbers |
| Reference (9) | Git, Docker, Linux, kubectl, Vim, SQL and npm/pnpm/yarn cheat sheets, ASCII Table, Key Code Viewer |

## Deploy to Vercel

There is no build step. Vercel serves the folder exactly as it is. `vercel.json` adds the headers that keep it private and let offline mode update properly, and `.vercelignore` leaves out files the site does not need (`docs/`, `scripts/`, this README).

**Option 1: from GitHub (updates on every push)**

```bash
git init && git add . && git commit -m "DevPocket"
git branch -M main
git remote add origin https://github.com/<you>/devpocket.git
git push -u origin main
```

Then on vercel.com: **Add New → Project → Import** the repo. Framework Preset: **Other**. Leave Build Command and Output Directory empty. Click **Deploy**.

**Option 2: from your terminal**

```bash
npm i -g vercel
vercel          # first run links the folder and makes a preview URL
vercel --prod   # puts it live
```

**What `vercel.json` sets**

| Setting | Why |
| --- | --- |
| Content Security Policy | Only files from this site can run or load. The page cannot contact any other server, which backs up the "nothing leaves your browser" promise. |
| `Cache-Control: max-age=0` on `sw.js` and `js/manifest.js` | Browsers check for a new version on every visit, so a new deploy reaches people on their next load. |
| One year cache on fonts | They never change, so they load once. |
| Redirect `/app.html` to `/#home` | Old links to the toolbox page still work. |
| `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` | Standard hardening. No camera, microphone or location access, no referrer sent to other sites. |

When you change any file, bump `VERSION` in `js/manifest.js` so the offline cache refreshes for everyone.

## Analytics, speed and search

**Vercel Web Analytics and Speed Insights.** `js/insights.js` loads both, only on the live https site. Turn them on once in the Vercel dashboard: open the project, then **Analytics → Enable** and **Speed Insights → Enable**, and redeploy. Each view is reported as a readable path, so the dashboard shows which tools people use:

| View | Path in the dashboard |
| --- | --- |
| Landing page | `/` |
| Toolbox home | `/home` |
| A category | `/c/security` |
| A tool | `/tools/jwt` |

**Microsoft Clarity** (project `zq8pum5f57`) adds heatmaps and session replays. It runs in no consent mode, so it sets no cookies and needs no cookie banner. The whole toolbox and the landing try box carry `data-clarity-mask="True"`, so replays show those areas as blank blocks: Clarity never sees tool input or results. Each view is tagged (`clarity("set", "view", "/tools/jwt")`) so you can filter replays by tool.

No cookies, nothing typed into a tool is sent, and page views and Clarity are skipped when the browser sends Do Not Track or Global Privacy Control. The status bar counts outside requests, with Clarity's shown separately as "analytics".

**Google Search Console.** `sitemap.xml` and `robots.txt` are at the site root, and `index.html` has a canonical link, Open Graph and Twitter preview tags (image: `assets/og-image.png`, rebuilt with `node scripts/build-og.js`) and WebApplication structured data. The site is verified with the `google-site-verification` meta tag in `index.html`. If the address ever changes from `https://devpocket-ivory.vercel.app/`, update it in `index.html`, `sitemap.xml` and `robots.txt`.

## Addresses

`index.html` holds two views. The part after `#` picks one:

| Address | Shows |
| --- | --- |
| `index.html`, `#welcome` | Landing page, top |
| `#why` `#when` `#how` `#try` `#tools` `#faq` | That landing section |
| `#home` | Toolbox home |
| `#c-security` | One category |
| `#jwt` | One tool |

## Features

- **Smart paste.** Paste anything on the page and the right tool opens.
- **Command palette.** `Ctrl K` (or `⌘ K`) to jump to any tool or action.
- **Pins, history and drafts.** Saved in your browser only, with one click to clear. Passwords and secrets typed into the Security tools are never saved.
- **Plain explanations.** Every tool has a "What is this and when do I use it?" panel.
- **Light and dark themes**, keyboard shortcuts, and layouts for phone, tablet and desktop.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the code is organised and how to add a tool.

## Third party code

All bundled locally so nothing loads from the internet:

- [Lucide](https://lucide.dev) icons, ISC License (only the icons used, in `js/core/icons.js`)
- [js-yaml](https://github.com/nodeca/js-yaml) 4.1.0, MIT License
- [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 1.4.4, MIT License
- JetBrains Mono and IBM Plex Sans fonts, SIL Open Font License
