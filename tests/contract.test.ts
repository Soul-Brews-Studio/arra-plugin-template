// The loader contract: this plugin goes through arra's REAL loader (src/plugins/unified-loader.ts) and the catalog reader
// (src/catalog/installed.ts, what `installPlugin` runs on a fresh clone). Run with ARRA_DIR=<arra checkout>.
import { describe, expect, test } from 'bun:test';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { arra, manifest, stage } from './helpers.ts';

async function load(edit?: (dir: string) => void) {
  const { loadUnifiedPlugins } = await arra('plugins/unified-loader.ts');
  const warnings: string[] = [];
  const { base, dir } = stage(edit);
  const runtime = await loadUnifiedPlugins({ dirs: [base], warn: (m: string) => warnings.push(m), timeoutMs: 2000 });
  return { runtime, warnings, dir };
}
const get = async (runtime: any, path: string) => runtime.routes[0].handle(new Request(`http://local${path}`));

describe('the loader accepts the plugin', () => {
  test('one plugin, no warnings, status ok, and every surface of plugin.json is registered', async () => {
    const { runtime, warnings } = await load();
    expect(warnings).toEqual([]);
    expect(runtime.pluginCount).toBe(1);
    expect(runtime.pluginStatuses()).toEqual([{ name: manifest.name, status: 'ok' }]);
    expect(runtime.mcpTools.map((t: any) => t.name)).toEqual(manifest.mcpTools.map((t: any) => t.name));
    expect(runtime.routes.length).toBe(manifest.apiRoutes.length);
    expect(runtime.menu.map((m: any) => m.path)).toEqual(manifest.menu.map((m: any) => m.path));
  });

  test('the catalog reader (the check installPlugin runs) keeps the page, the menu, the settings and what it provides', async () => {
    const { readInstalled } = await arra('catalog/installed.ts');
    const { dir } = stage();
    const found = readInstalled(dir);
    expect(found).not.toBeNull();
    expect(found.def.name).toBe(manifest.name);
    expect(found.def.pages).toEqual(manifest.pages);
    expect(found.def.menu.map((m: any) => m.label)).toEqual(manifest.menu.map((m: any) => m.label));
    expect(Object.keys(found.def.config)).toEqual(Object.keys(manifest.configSchema.properties));
    expect([...found.def.provides].sort()).toEqual(['api', 'mcp', 'menu', 'page']);
  });
});

describe('the handlers answer through the loader', () => {
  test('the API route returns the handler object as JSON, and reads its query', async () => {
    const { runtime } = await load();
    const res = await get(runtime, `${manifest.apiRoutes[0].path}?name=Nat`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ greeting: 'hello', message: 'hello, Nat' });
  });

  test('the MCP tool reads its arguments from the body and shares the route\'s logic', async () => {
    const { runtime } = await load();
    expect(await runtime.callMcpTool(manifest.mcpTools[0].name, { name: 'Nat' })).toEqual({ greeting: 'hello', message: 'hello, Nat' });
    expect(await runtime.callMcpTool(manifest.mcpTools[0].name, {})).toEqual({ greeting: 'hello', message: 'hello, world' });
  });

  test('config from plugin.json reaches the handler as ctx.config', async () => {
    const { runtime } = await load((dir) => {
      const file = join(dir, 'plugin.json');
      const m = JSON.parse(readFileSync(file, 'utf8'));
      m.config = { greeting: 'sawasdee', target: 'oracle' };
      writeFileSync(file, JSON.stringify(m));
    });
    expect(((await (await get(runtime, manifest.apiRoutes[0].path)).json()) as any).message).toBe('sawasdee, oracle');
  });
});

describe('what the loader refuses (so a break would show here)', () => {
  test('a handler name that index.ts does not export is { ok:false, handler not found }, not a silent default', async () => {
    const { runtime } = await load((dir) => {
      const file = join(dir, 'plugin.json');
      const m = JSON.parse(readFileSync(file, 'utf8'));
      m.mcpTools[0].handler = 'helloTypo';
      writeFileSync(file, JSON.stringify(m));
    });
    expect(await runtime.callMcpTool(manifest.mcpTools[0].name, {})).toMatchObject({ ok: false, error: expect.stringContaining('handler not found') });
  });

  test('a config value that breaks configSchema skips the plugin with a warning', async () => {
    const { runtime, warnings } = await load((dir) => {
      const file = join(dir, 'plugin.json');
      const m = JSON.parse(readFileSync(file, 'utf8'));
      m.config = { greeting: 42 };
      writeFileSync(file, JSON.stringify(m));
    });
    expect(runtime.pluginCount).toBe(0);
    expect(warnings.join('\n')).toContain('greeting');
  });

  test('a relative route path is refused', async () => {
    const { runtime, warnings } = await load((dir) => {
      const file = join(dir, 'plugin.json');
      const m = JSON.parse(readFileSync(file, 'utf8'));
      m.apiRoutes[0].path = 'api/plugins/example/hello';
      writeFileSync(file, JSON.stringify(m));
    });
    expect(runtime.pluginCount).toBe(0);
    expect(warnings.join('\n')).toContain('absolute path');
  });
});
