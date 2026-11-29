# Repository guide

- Use Node.js 24 and npm. Install project dependencies with `npm ci`.
- Run `npm run format`, `npm run check`, `npm run build`, and `npm run test:e2e` before opening a pull request.
- Use Conventional Commits. Husky runs lint-staged before a commit and commitlint against the message.
- Keep shared rules in `src/domain`. Keep storage and backup boundaries in `src/storage` and `src/domain`.
- Preserve the `fixlife` design at desktop and mobile widths. Use semantic elements and retain keyboard support and reduced-motion behavior.
- Keep translated copy in `src/i18n/messages`. Update every supported locale before changing displayed copy. Preserve stable IDs for prompts, phases, notes, and session records.
- Keep a new workspace empty. Keep previews separate from writable sessions.
- Use sample fixtures for tests, screenshots, and issues. Treat exported backups as personal records.
- Prefer descriptive names and clear code. Default technical documentation and development messages to English.
- When Python is needed, use `uv` and keep dependencies isolated.
- Use `.worktrees/` inside this repository when a separate worktree is needed.
