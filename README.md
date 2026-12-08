# arra-plugin-template

A starting point for an arra plugin repo: one API route, one MCP tool, one menu item, one page module and a settings schema, with the tests every plugin repo keeps. Use this repo as a GitHub template, rename `example`, replace the handlers.

## Install

An installed plugin from this template looks like this (replace `example` with your plugin's repo):

```
maw plugin install Soul-Brews-Studio/arra-example
arra plugin install Soul-Brews-Studio/arra-example
```

Update: `maw plugin update example`

Install straight from GitHub. The installer clones the whole repo (`git clone --depth 1`), so every file the plugin needs, including any built bundle, is committed.

## Quick start

```
gh repo create Soul-Brews-Studio/arra-<feature> --template Soul-Brews-Studio/arra-plugin-template --public --clone
cd arra-<feature>
# 1. rename: plugin.json name, the route paths, the tool name, example.mjs, the menu label, justfile name
# 2. write the handlers in index.ts; list each one in plugin.json
just check test        # needs ARRA_DIR, see Configuration
just install           # copies into ~/.arra/plugins/<name>; no restart
```

| file | what it is |
|---|---|
| `plugin.json` | the manifest: `apiRoutes`, `mcpTools`, `menu`, `pages`, `configSchema` and `config` |
| `index.ts` | the handlers; each one is a named export, with no `default` |
| `example.mjs` | the page module (`default.mount(ctx)`), DOM only, no `innerHTML` |
| `tests/hygiene.test.ts` | files within 250 lines, no HTML injection, no core imports, the manifest names real files and handlers |
| `tests/manifest.test.ts` | route paths, tool names, menu and page paths, settings |
| `tests/contract.test.ts` | loads the plugin through arra's real loader and the catalog reader, then calls the route and the tool |
| `justfile` | `check`, `test`, `install`: the same names in every plugin repo |
| `.github/workflows/check.yml` | clones arra at `ARRA_REF` and runs `just check test` |

## Configuration

| variable | default | meaning |
|---|---|---|
| `ARRA_DIR` | `../arra-oracle-v3` | a checkout of arra-oracle-v3 with `node_modules`, new enough to have `src/catalog/installed.ts`; the contract test imports its loader and catalog reader |
| `ARRA_PLUGINS` | `~/.arra/plugins` | where `just install` copies the plugin |
| `ARRA_REF` (CI) | `alpha` | the arra tag or branch CI tests against |

Plugin settings live in `plugin.json`: `configSchema` (JSON Schema, checked when the plugin loads) and `config` (the defaults). A handler reads them as `ctx.config`.

## Notes

- A handler receives `{ source, plugin, args, request, params, query, body, config }`. Return a plain object for a 200 JSON body, `{ ok: false, status, error }` for an error the caller should see, or a `Response` when the status or bytes must match an old route.
- Export every handler by name and do not export `default`: the loader falls back to `default` when a name is missing, which hides a typo.
- A plugin never imports arra's source. It talks to arra through its context, its HTTP routes and its MCP tools.
- Default handler time limit is 5,000 ms (`ARRA_PLUGIN_TIMEOUT_MS`).
- Pages mount at `/map?view=<x>` today. Plugin MCP tools are not served over Streamable HTTP.
- The plugin name should equal the built-in catalog name when a feature moves out of arra, so the saved on/off and settings carry over.
- Moving a feature out of arra core follows `docs/plugin-split/RECIPE.md` in arra-oracle-v3.

## Development

```
git clone https://github.com/Soul-Brews-Studio/arra-oracle-v3 ../arra-oracle-v3 && (cd ../arra-oracle-v3 && bun install)
just check test
```

`just test` runs `bun test --isolate tests/`. The contract test fails, it does not skip, when `ARRA_DIR` does not point at an arra checkout.

Versioning: CalVer `yy.m.d-alpha.HMM`, `just calver` to bump.
