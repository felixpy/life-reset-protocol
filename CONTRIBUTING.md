# Contributing

Start with the [development setup](README.md#develop). Check existing issues before opening a change. Keep each pull request focused on one outcome and describe how you verified it.

## Make a change

1. Create a branch from `main`.
2. Make the change and run `npm run format`, `npm run check`, and `npm run build`.
3. Run the browser tests after route, storage, export, or interaction changes.
4. Commit with a Conventional Commit such as `fix(protocol): retain cursor after refresh`. Open a pull request with desktop and mobile screenshots for visual changes.

Use the built-in sample for screenshots and examples. Report reproducible bugs with the browser, viewport, locale, and steps.

## Translate

Each language lives in its own TypeScript file under [`src/i18n/messages`](src/i18n/messages). English defines the message shape. Keep the order of prompt, phase, model, and example arrays aligned with the domain IDs in [`protocol.ts`](src/domain/protocol.ts). Leave user-entered answers untouched when switching languages.

Translate for the reader. Keep the level of formality consistent, preserve the purpose of each question, and let labels wrap naturally. Verify the home page, writing room, and game sheet at a phone width. Add new locales in [`locales.ts`](src/i18n/locales.ts) and register them in [`index.ts`](src/i18n/index.ts). Add a font only where the existing stack lacks coverage.

See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) for community expectations and [SECURITY.md](SECURITY.md) for private reports.
