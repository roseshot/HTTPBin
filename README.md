# HTTPBin Workers

[![CI](https://github.com/roseshot/HTTPBin/actions/workflows/ci.yml/badge.svg)](https://github.com/roseshot/HTTPBin/actions/workflows/ci.yml)

An RFC-oriented HTTP testing and inspection service built on Cloudflare Workers, with an interactive playground and OpenAPI documentation.

## Features

- Inspect HTTP methods, headers, query parameters, request bodies, and file uploads.
- Test authentication, redirects, cookies, status codes, and streaming responses.
- Explore caching, conditional requests, byte ranges, compression, and content negotiation.
- Test HTTP QUERY, Problem Details, Content-Digest, and modern response fields.
- Build and replay requests in the browser, or use any HTTP client.
- Browse the web interface in 18 languages, including right-to-left Arabic; API responses remain unchanged.

Designed around modern HTTP semantics rather than compatibility with the original HTTPBin.

## Quick start

Requires [Bun](https://bun.sh) 1.5.0 and Node.js 26.15.1 (LTS). The `packageManager` field and `.node-version` pin the toolchain used by GitHub Actions and Cloudflare Workers Builds.

```sh
bun install
bun run dev
```

Open the local URL printed by Vite to use the API explorer and playground.

```sh
curl -i 'http://localhost:5173/get?hello=world'
curl -i -X POST 'http://localhost:5173/post' -H 'Content-Type: application/json' -d '{"hello":"world"}'
```

## Development

```sh
bun run format:check
bun run lint
bun run typecheck
bun run test
bun run build
```

## Project layout

- `src/App.tsx` composes the page shell and initializes typed localization context; `src/features/endpoints/` owns endpoint navigation and reference documentation.
- `src/features/playground/` owns request draft state, request construction, streaming execution, and response rendering; pure TypeScript helpers are tested independently.
- Shared controls use accessible native form elements and keyboard-operable tabs.
- `worker/index.ts` registers Hono routes from `worker/routes/`; reusable HTTP logic lives in `worker/lib/`, and deterministic image data lives in `worker/fixtures/`.
- `shared/` contains endpoint metadata and RFC coverage shared by the API and interface.
- Tests live beside their modules; `tests/` contains Vitest interaction tests. Keep editable state with its closest owner using Solid signals and stores, use memos for computed values, and reserve effects for external synchronization. Request construction stays framework-independent; lifecycle cleanup handles pending requests, object URLs and timers.

Format supported repository files with `bun run format`. The pinned Bun formatter uses the shared `bunfig.toml` rules (two spaces, double quotes, semicolons, and a 100-column print width); generated and lock files are excluded. CI checks formatting even on documentation-only changes.

TypeScript targets the fixed ES2026 language and standard-library level, using native ESM (`module: ESNext`) for Vite to bundle. The Worker build targets ES2026; the browser build keeps Vite's `baseline-widely-available` compatibility target. Build targets handle syntax, not polyfills for unsupported runtime APIs.

Dependencies are pinned in `bun.lock`. Use the latest stable releases and the current Node.js LTS when updating the toolchain; validate changes before deploying. CI runs frozen installation, Oxlint, strict TypeScript checks, Bun unit/API tests, Vitest component tests, Vite builds, and a credential-free Cloudflare deployment dry-run.

## Deployment

Authenticate with Cloudflare, configure a custom domain or route, then run:

```sh
bun run deploy
```

The default `workers.dev` and preview URLs are disabled in `cloudflare.config.ts`.

### Cloudflare Workers Builds (Git integration)

For an existing Worker connected to this repository, open **Settings → Build** in the Cloudflare dashboard and use the following commands from the repository root:

| Setting        | Value                     |
| -------------- | ------------------------- |
| Build command  | `bun run build`           |
| Deploy command | `bun run deploy:prebuilt` |

The deploy command runs the project-pinned `cf deploy --prebuilt` against `.cloudflare/output/v1/` produced by the Vite build. Do not use `npx wrangler deploy`: Wrangler uses a different configuration format and refuses this Build Output. Changing the repository does not automatically update the commands stored in Workers Builds; save the settings and retry the failed build.

Validate a build and deployment plan locally without uploading or requiring Cloudflare credentials:

```sh
bun install --frozen-lockfile
bun run build
bun run deploy:prebuilt --dry-run
```

See [Cloudflare Build settings](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) and [deploying prebuilt Build Output](https://developers.cloudflare.com/cf/projects/#deploy-a-prebuilt-build).

## Documentation

- `/docs` — API explorer and playground
- `/standards` — RFC coverage and limitations
- `/openapi.json` — OpenAPI 3.2.1 specification
- [HTTP semantics and runtime limitations](docs/http-semantics.md)

The service is intended for testing. Do not send real credentials or sensitive data to public instances.

## Dependabot auto-merge

Dependabot opens Bun and GitHub Actions dependency-update PRs on its configured weekly schedule. Every Dependabot PR is squash-merged after the `CI` pull-request workflow succeeds, regardless of update type or version (including major, minor, patch, and prerelease). No manual auto-merge opt-in is needed.

The [Dependabot auto-merge workflow](.github/workflows/dependabot-auto-merge.yml) confirms the PR is authored by `dependabot[bot]`, targets `main`, and still matches the successful CI head SHA. Updates are queued rather than competing to merge. If the tested base is stale or unavailable, read-only CI rechecks the exact merge commit against the current base before auto-merge. Failed or cancelled CI cannot trigger a merge. After each successful squash merge, the workflow explicitly dispatches CI on `main`. Merge conflicts, concurrent changes to the branch, and enforced GitHub repository rules may still block merging.

## License

[GNU AGPL-3.0](LICENSE).
