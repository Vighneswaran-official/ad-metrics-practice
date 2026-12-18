# Ad metrics practice

Interactive PWA for practising Meta Ads and Google Ads funnel math — organized by **Top of funnel**, **Mid of funnel**, **Bottom of funnel**, and **Full funnel**.

Live app: https://vighneswaran-official.github.io/ad-metrics-practice/

## Features

- **Funnel-stage questions**: Top of funnel (awareness, impressions, CPM, CTR), Mid of funnel (consideration, clicks, CPC, CVR), Bottom of funnel (conversions, CPA, ROAS, uplift, comparison, days), Full funnel (end-to-end multi-step & video/daily), and Mixed.
- **Visual funnel breakdown**: Highlights given metrics and the target metric as you work through each step.
- **Inline math in the answer box**: Type expressions directly (e.g. `12000 / 24 * 1000`, `112 / 1400 * 100`, or `500 * 4%`), press `=` or click the live preview to evaluate, or click **Check** directly.
- **Step-by-step teaching (`Teach me`)**, **Formulas** reference & **Tricks** quiz, and browser-saved **Progress** tracking.
- **Offline-ready PWA** with service worker caching.

## Project structure

```text
ad-metrics-practice/
├── index.html              # Semantic app markup
├── manifest.webmanifest    # PWA manifest
├── sw.js                   # Service worker (network-first with offline cache)
├── css/
│   └── styles.css          # Theme, layout, funnel, and view styles
├── js/
│   ├── data.js             # Metrics, formulas, funnel templates, world generator
│   ├── math.js             # Safe inline arithmetic expression parser
│   └── app.js              # UI rendering, question flow, quiz, and storage
└── icons/
    ├── apple-touch-icon.png
    ├── icon-192.png
    └── icon-512.png
```

## Local preview

Open `index.html` directly or serve the folder with any static server:

```sh
npx serve .
```
