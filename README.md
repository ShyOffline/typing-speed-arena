# Typing Speed Arena

A clean, distraction-free, **100% offline-first** typing speed trainer and per-key analytics studio built with zero dependencies using vanilla HTML, CSS, and modular ES JavaScript.

## Download & Quick Start

### Option 1 (Recommended — Offline ZIP Release, No Git or Node required)

**[⬇ Download `typing-speed-arena-v1.1.0.zip`](https://github.com/ShyOffline/typing-speed-arena/releases/download/v1.1.0/typing-speed-arena-v1.1.0.zip)** · **[View Latest Release](https://github.com/ShyOffline/typing-speed-arena/releases/latest)**

1. Download **`typing-speed-arena-v1.1.0.zip`** from the link above (or from **Releases** in the right-hand GitHub sidebar).
2. Unzip the archive into any folder.
3. Double-click **`index.html`** to open it directly in any modern browser — it works completely offline with zero build step, server, or network requests.

### Option 2: Static Hosting or Local Dev Server

Serve the repository root with any static file server (loads native ES modules via `<script type="module">`) or deploy directly to GitHub Pages, Cloudflare Pages, or Netlify:

```bash
npx serve .
# or
python3 -m http.server 8000
```

### Option 3: Clone with Git

```bash
git clone https://github.com/ShyOffline/typing-speed-arena.git
cd typing-speed-arena
# Open index.html directly in your browser, or run a local server:
python3 -m http.server 8000
```

## Features

- **5 Practice Modes + Modifiers**
  - **Timed Mode** — `15s`, `30s`, `60s`, and `120s` sprints with continuous word generation plus toggleable **Punctuation** and **Numbers** modifiers.
  - **Word Count Mode** — `25`, `50`, and `100` word runs with **Punctuation** and **Numbers** modifiers.
  - **Real Code Snippets** — 25 curated idioms across **JavaScript**, **Python**, **TypeScript**, **Rust**, and **Bash**, featuring syntax highlighting on typed tokens, editor-style line numbers, active-line highlight, and toggleable **Auto-indent**.
  - **Quotes & Custom Text** — Curated **Short**, **Medium**, and **Long** quotes, plus a **Custom** text composer (`Ctrl`+`Enter` quick-start) with smart-quote normalization.
  - **Weak Keys Drill** — Automatically builds targeted practice (`25` or `50` words) weighted toward your slowest and lowest-accuracy keys.
- **Zero-Lag Typing Experience & Preferences**
  - Exact 3-line smooth-scrolling viewport, configurable caret styles (`Line`, `Block`, `Underline`), text size scaling (`S` / `M` / `L`), **Ghost Pace Caret** (`PB` or `60`–`120` WPM), and Caps Lock warning.
  - Live **WPM**, **Raw WPM**, **Accuracy %**, mode **Personal Best** target, and blind-mode toggle to hide live speed.
  - Optional synthesized **Web Audio API** sound profiles (`Off`, `Subtle`, `Tactile`, `Typewriter`).
- **Analytics, Finger Balance & Per-Key Heatmap**
  - Post-run results with **WPM**, **Raw WPM**, **Accuracy %**, **Consistency %**, character breakdown, **vs PB** delta, **Copy Summary**, and an interactive **WPM-over-time SVG graph**.
  - Full interactive **ANSI Keyboard Heatmap**, **Finger & Hand Balance**, **Slowest Key Transitions (Bigrams)**, and a multi-session **Speed Trend** SVG chart in History.
- **100% Local Persistence & Backup**
  - Saves personal bests per mode (including modifier variants), run history (up to 250 runs), local daily streaks, and preferences in `localStorage`.
  - **JSON Export / Import** (`Merge` or `Replace` strategies) to back up or transfer stats across browsers and devices.

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Tab` then `Enter` | Restart current session |
| `Esc` | Instant restart (or close Custom Text editor) |
| `Ctrl` / `Alt` + `Backspace` | Delete whole word |
| `Enter` (on Results screen) | Start next test |

## Architecture

```text
.
├── index.html                  # Semantic UI shell + file:// / module loader
├── styles.css                  # Warm charcoal dark & alabaster light themes
├── assets/
│   ├── favicon.svg             # Vector keycap favicon
│   └── standalone.js           # Offline file:// bundle (built from src/)
├── scripts/
│   ├── build-standalone.mjs    # Zero-dep ES module -> IIFE bundler
│   └── package.mjs             # Produces dist/typing-speed-arena-v<version>.zip
├── src/
│   ├── main.js                 # UI controller, input handler & focus mode
│   ├── audio/sound.js          # Web Audio API keystroke synthesizer
│   ├── content/
│   │   ├── words.js            # Word dictionary & weak-key drill generator
│   │   ├── snippets.js         # 25 JS/Python/TS/Rust/Bash code snippets
│   │   └── quotes.js           # 24 quotes & custom text normalizer
│   ├── engine/
│   │   ├── typing-engine.js    # Pure prose, timed & code typing state machine
│   │   ├── metrics.js          # WPM, Raw WPM, Accuracy & Consistency math
│   │   ├── heatmap.js          # Per-key scoring, latency & substitution map
│   │   └── storage.js          # Local persistence, streaks, PBs & JSON backup
│   └── ui/
│       ├── chart.js            # Interactive SVG WPM-over-time chart
│       └── keyboard.js         # Interactive ANSI keyboard heatmap renderer
└── tests/                      # Node built-in test runner unit tests
```

## Development, Testing & Packaging

Requires Node.js 20+ (no external packages or `npm install` needed):

```bash
npm run build     # Rebuild assets/standalone.js from src/
npm run check     # Verify standalone bundle sync & JS syntax across all files
npm test          # Run unit test suite (node --test)
npm run package   # Build dist/typing-speed-arena-v<version>.zip
```
