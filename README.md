<div align="center">

<img src="public/brand/icon.svg" alt="" width="58" height="58">

# One-Day Reset

**Give one day to the life you want to build.**

[Open the app](https://oneday-protocol.pages.dev) · [简体中文](README.zh-CN.md) · [Contribute](CONTRIBUTING.md)

[![CI](https://github.com/felixpy/life-reset-protocol/actions/workflows/ci.yml/badge.svg)](https://github.com/felixpy/life-reset-protocol/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-d9381e?style=flat)](LICENSE)
[![Languages: 7](https://img.shields.io/badge/languages-7-22252b?style=flat)](src/i18n/messages)
[![Cloudflare Pages](https://img.shields.io/badge/Cloudflare-Pages-f38020?style=flat&logo=cloudflare&logoColor=white)](https://oneday-protocol.pages.dev)

<a href="https://x.com/thedankoe/status/2010751592346030461"><img src="https://pbs.twimg.com/media/G-efypCbQAEEi8a?format=jpg&amp;name=900x900" alt="Cover of Dan Koe’s essay How to fix your entire life in 1 day" width="900"></a>

</div>

## Three acts

|     | Act              | What you do                                                                                                                                                     |
| --- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I   | **The Mind**     | Explore five interactive models and collect notes about how you act, what you protect, and how you learn.                                                       |
| II  | **The Protocol** | Write through 14 morning questions, schedule six moments to pause during the day, then turn your observations into plans for the year, the month, and tomorrow. |
| III | **The Game**     | Open a single sheet with what you want, what you refuse to drift toward, your next project, and the rules you intend to keep.                                   |

Your first visit starts with an empty workspace. The sample is a separate, read-only view. Notes, plans, and daily check-ins are stored in your browser. JSON backs up the whole workspace, including archived sessions. The Game Sheet exports to Markdown, PNG, and print-ready PDF through your browser. The calendar export creates six local-time events and reminders for today or tomorrow.

## Develop

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open [http://127.0.0.1:5174](http://127.0.0.1:5174).

```sh
npm run check
npm run build
npx playwright install chromium
npm run test:e2e
```

| Path                                     | Owns                                                                       |
| ---------------------------------------- | -------------------------------------------------------------------------- |
| [`src/app`](src/app)                     | URL routing, session actions, app composition                              |
| [`src/features`](src/features)           | Home, interactive models, writing room, Life Game Sheet                    |
| [`src/domain`](src/domain)               | Prompt IDs, session schema, daily progress, export formats                 |
| [`src/storage`](src/storage)             | Browser storage, schema validation, cross-tab refresh                      |
| [`src/i18n/messages`](src/i18n/messages) | English, Simplified Chinese, Japanese, Spanish, French, German, and Korean |
| [`tests`](tests)                         | Browser coverage for desktop and mobile                                    |

See [Architecture](docs/architecture.md), [Deployment](docs/deployment.md), and [Contributing](CONTRIBUTING.md) for the data contract, Pages settings, and translation workflow.

## Credits

The exercises are an independent adaptation of Dan Koe’s essay _How to fix your entire life in 1 day_. [Original post](https://x.com/thedankoe/status/2010751592346030461) · [Author’s newsletter](https://letters.thedankoe.com/p/how-to-fix-your-entire-life-in-1)

The application code is released under the [MIT License](LICENSE). See [asset attribution](docs/credits.md) for images, fonts, and icons.
