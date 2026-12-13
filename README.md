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

Requires [Bun](https://bun.sh).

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
bun run lint
bun run typecheck
bun run test
bun run build
```

## Project layout

- `src/App.svelte` composes the page shell and initializes typed localization context; `src/features/endpoints/` owns endpoint navigation and reference documentation.
- `src/features/playground/` owns request draft state, request construction, streaming execution, and response rendering; pure TypeScript helpers are tested independently.
- `src/components/ui/` wraps accessible Bits UI primitives while preserving the existing design tokens.
- `src/app.css` defines shared native CSS tokens, resets, and common form/documentation primitives. Components own their scoped styles and responsive rules; Bits UI portal selectors remain global. No utility-CSS framework is required.
- `worker/index.ts` registers Hono routes from `worker/routes/`; reusable HTTP logic lives in `worker/lib/`, and deterministic image data lives in `worker/fixtures/`.
- `shared/` contains endpoint metadata and RFC coverage shared by the API and interface.
- Tests live beside their modules; `tests/` contains Vitest interaction tests. Keep editable state with its closest owner (`$state`), use `$derived` for computed values, and reserve effects for external synchronization. Request construction stays framework-independent; lifecycle cleanup handles pending requests, object URLs and timers.

Dependencies are pinned in `bun.lock`. CI uses `bun install --frozen-lockfile`, Oxlint, TypeScript strict checks, Bun unit/API tests, Vitest Happy DOM component interaction tests and Svelte component type checks, and Vite builds.

## Deployment

Authenticate with Cloudflare, configure a custom domain or route, then run:

```sh
bun run deploy
```

The default `workers.dev` and preview URLs are disabled in `wrangler.jsonc`.

## Documentation

- `/docs` — API explorer and playground
- `/standards` — RFC coverage and limitations
- `/openapi.json` — OpenAPI 3.2.1 specification
- [HTTP semantics and runtime limitations](docs/http-semantics.md)

The service is intended for testing. Do not send real credentials or sensitive data to public instances.

## Dependabot auto-merge

Dependabot opens Bun and GitHub Actions dependency-update PRs on its configured weekly schedule. Every Dependabot PR is squash-merged after the `CI` pull-request workflow succeeds, regardless of update type or version (including major, minor, patch, and prerelease). No manual auto-merge opt-in is needed.

The [Dependabot auto-merge workflow](.github/workflows/dependabot-auto-merge.yml) confirms the PR is authored by `dependabot[bot]` and that its current head SHA exactly matches the successful CI run before merging. Failed or cancelled CI cannot trigger a merge. Merge conflicts and enforced GitHub repository rules may still block merging.

## License

[GNU AGPL-3.0](LICENSE).
