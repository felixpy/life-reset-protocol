# Architecture

The app is a static React and TypeScript application built with Vite. Routes point directly to the five models, three phases, and the personal or sample Game Sheet. The Cloudflare Pages SPA fallback serves these paths on a direct visit. Browser history handles in-app navigation.

```mermaid
flowchart LR
    Screens --> Actions
    Actions --> Session
    Session --> LocalStorage
    Session --> Exports
    Catalogs --> Screens
    Sample --> Screens
```

## Local data

The `one-day-reset.workspace` key stores a versioned JSON workspace in the current origin. A new workspace has an English locale, an empty archive, and a null current session. The first edit creates a session. The sample has separate, in-memory data.

- A workspace contains the selected locale, one current session, and complete archived sessions.
- A session has a UUID, a local start date, stable-ID notes, up to three daily actions, personal rules, a protocol cursor, and daily completion history.
- A completion entry references action IDs for one local calendar date. Removing an action can change today’s plan while preserving old dates.
- The JSON export uses the same schema as storage. Zod validates a backup before it can replace the current workspace. A future schema version should add an explicit migration before changing an existing record.
- The browser storage event updates other open tabs. Each write reads the latest stored workspace before applying the change. For concurrent writes, browser storage has last-write-wins semantics.
- If writing fails, the app keeps edits in memory and offers the existing JSON backup path.

## Data boundaries

There is no login, analytics, or remote API for writing. Fonts and artwork are served by the same origin. A calendar file contains only the built-in prompt text and scheduled times. Markdown, PNG, PDF, and JSON exports are generated on the device.
