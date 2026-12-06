# ADR 018: Rename Cogitato to Prototato

- **Status:** Accepted
- **Date:** 2026-12-06
- **Supersedes:** the naming part of [ADR 016](016-naming-and-distribution.md). Its license, release process and repo setup still hold.

## Context
ADR 016 picked Cogitato as a provisional name. The product is renamed to Prototato, everywhere, before anyone uses it.

The GitHub name `prototato` belongs to an unrelated personal account, so the GitHub org is `prototato-design`. The npm scope `@prototato` and the org `prototato-design` were created on 2026-12-06.

## Decision
- **Full rename, no split.** Code, packages, plugin, repos, domains and marketing all say Prototato. Keeping `cogitato` as the technical name behind a Prototato brand was considered and dropped.

| Was | Is |
|---|---|
| `@cogitato/*` | `@prototato/*` |
| `create-cogitato`, `npm create cogitato` | `create-prototato`, `npm create prototato` |
| Plugin and marketplace `cogitato@cogitato` | `prototato@prototato` |
| MCP tools `mcp__plugin_cogitato_kit__*`, server `cogitato-kit` | `mcp__plugin_prototato_kit__*`, `prototato-kit` |
| Skill commands `/cogitato:*` | `/prototato:*` |
| `cogitato/cogitato`, `cogitato/cogitato-platform` | `prototato-design/prototato`, `prototato-design/prototato-platform` |

- **Brand-free names don't change** (ADR 016): `design/`, `kit/`, `--kit-*`, `kit-ui-*`, `kit:*` messages, `data-kit-*`, `/__kit`, `/__kit-data/`, `virtual:kit/*`, the `kit` command, `KIT_PROJECT`, the `"kit"` key, `https://kit.local/schema/*`. No format changes shape, so no `schemaVersion` changes.
- **No migration.** Nobody uses the product yet. A workspace made with 0.2.0 or earlier keeps working on the old packages, but its plugin settings name the old plugin, so it loses the plugin. Recreate it with `npm create prototato@latest`.
- **The first Prototato release is 0.3.0.** The `@prototato` packages start there; versions don't carry over between npm names.
- **The old names are kept, not given up.** The repos are transferred, not the org renamed. The `cogitato` GitHub org and the `@cogitato` npm org stay ours, and the old packages are deprecated, not unpublished. Published 0.2.0 workspaces install their plugin from `cogitato/cogitato`, so nobody else may own that name.
- **History stays as written:** changelogs, ADRs 001–017 and finished plans.

## Consequences
- **ADR 016 got one thing wrong:** it said a rename wouldn't change prototypes' files. Workspaces contain the npm scope in dependencies, imports, `vite.config.ts`, `tsconfig.json` and `$schema` paths, and the plugin names in `.claude/settings.json`. That didn't matter here, with no users. A future rename with users would need a migration command in `kit-cli`.
- **New packages need setup again.** Each package is published once by hand, so trusted publishing can be set up for `prototato-design/prototato` and `release.yml`, staging only.
- **Links work only after the transfer.** The repo URLs in `package.json`, the plugin and the docs point at `prototato-design`.
