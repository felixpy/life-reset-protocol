<div align="center">

<img src="public/brand/icon.svg" alt="" width="58" height="58">

# 一日重启

**留出一天，重新看看你想过怎样的生活。**

[打开应用](https://oneday-protocol.pages.dev) · [English](README.md) · [参与贡献](CONTRIBUTING.md)

[![CI](https://github.com/felixpy/life-reset-protocol/actions/workflows/ci.yml/badge.svg)](https://github.com/felixpy/life-reset-protocol/actions/workflows/ci.yml)
[![MIT 协议](https://img.shields.io/badge/license-MIT-d9381e?style=flat)](LICENSE)
[![七种语言](https://img.shields.io/badge/languages-7-22252b?style=flat)](src/i18n/messages)
[![Cloudflare Pages](https://img.shields.io/badge/Cloudflare-Pages-f38020?style=flat&logo=cloudflare&logoColor=white)](https://oneday-protocol.pages.dev)

<a href="https://x.com/thedankoe/status/2010751592346030461"><img src="https://pbs.twimg.com/media/G-efypCbQAEEi8a?format=jpg&amp;name=900x900" alt="Dan Koe 文章《How to fix your entire life in 1 day》的封面" width="900"></a>

</div>

## 三幕流程

|     | 幕           | 你会做什么                                                                                         |
| --- | ------------ | -------------------------------------------------------------------------------------------------- |
| I   | **重塑认知** | 用五个交互模型理解身份、动机和反馈，并记下与你有关的观察。                                         |
| II  | **一日协议** | 早间写下 14 个问题的答案，白天安排六次停顿，晚上把观察整理成一年的方向、一个月的项目和明天的行动。 |
| III | **人生游戏** | 在一张面板上看见想要的生活、想避开的生活、下一项任务和愿意守住的底线。                             |

第一次打开时，工作区是空的。示例面板可以单独浏览。答复、行动和完成记录保存在当前浏览器。JSON 可备份当前与历史会话，面板支持导出 Markdown、PNG 海报和通过浏览器打印为 PDF。日历文件可以把 6 条提醒加入今天或明天的本地日程。

## 本地开发

使用 Node.js 24 和 npm。

```sh
npm ci
npm run dev
```

打开 [http://127.0.0.1:5174](http://127.0.0.1:5174)。

```sh
npm run check
npm run build
npx playwright install chromium
npm run test:e2e
```

| 目录                                     | 职责                                             |
| ---------------------------------------- | ------------------------------------------------ |
| [`src/app`](src/app)                     | 路由、会话操作与页面组装                         |
| [`src/features`](src/features)           | 首页、交互模型、书写室和人生游戏面板             |
| [`src/domain`](src/domain)               | 问题 ID、会话结构、打卡进度和导出格式            |
| [`src/storage`](src/storage)             | 本机存储、数据校验与跨标签页刷新                 |
| [`src/i18n/messages`](src/i18n/messages) | 英语、简体中文、日语、西班牙语、法语、德语和韩语 |
| [`tests`](tests)                         | 桌面和移动端浏览器测试                           |

关于数据结构、Pages 配置和翻译维护，请见[架构](docs/architecture.md)、[部署](docs/deployment.md)和[贡献指南](CONTRIBUTING.md)。

## 来源与协议

本应用的练习改编自 Dan Koe 的文章《How to fix your entire life in 1 day》。[X 上的原文](https://x.com/thedankoe/status/2010751592346030461) · [作者通讯](https://letters.thedankoe.com/p/how-to-fix-your-entire-life-in-1)

应用代码采用 [MIT 协议](LICENSE)。图片、字体和图标见[素材归属](docs/credits.md)。
