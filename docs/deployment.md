# Deploying to Cloudflare Pages

Production runs at [oneday-protocol.pages.dev](https://oneday-protocol.pages.dev).

| Setting                          | Value                            |
| -------------------------------- | -------------------------------- |
| Cloudflare Pages project         | `oneday-protocol`                |
| GitHub repository                | `felixpy/life-reset-protocol`    |
| Production branch                | `main`                           |
| Automatic production deployments | Enabled                          |
| Automatic preview deployments    | Disabled                         |
| Build command                    | `npm run build`                  |
| Output directory                 | `dist`                           |
| Node                             | Node.js 24, from `.node-version` |

CI checks types, lint, formatting, builds, and desktop/mobile browser tests. Cloudflare builds and publishes every push to `main`, including a merged pull request. On an account that hosts a fork, create a separate Pages project through Git integration and select the fork.

In Pages, match the deployment commit to GitHub, open the production URL, and load a deep link such as `/protocol/morning` directly. The standard Pages single-page application fallback handles deep links. [Cloudflare Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/)

The application needs no deployment secrets or runtime bindings.
