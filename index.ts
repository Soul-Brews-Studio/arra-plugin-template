// example: the server side of the template. The loader (arra src/plugins/unified-loader.ts) calls a handler with
// { source, plugin, args, request, params, query, body, config }. Rules that bite:
//  - export every handler plugin.json names, BY NAME, and no `default`: the loader falls back to `default` when a name is
//    missing, which hides a typo in plugin.json behind a handler that answers something else.
//  - return a plain object for a 200 JSON body, `{ ok:false, status, error }` for a failure the caller should see, or a
//    `Response` when status, headers or bytes must match an old route exactly. A thrown error becomes a 500.
//  - never import arra's own source (`@/...`): a plugin talks to arra through its context and its HTTP/MCP surface only.
export interface HandlerContext {
  source: 'api' | 'mcp' | 'cli' | 'server' | 'init' | 'destroy';
  plugin: string;
  query?: Record<string, unknown>;
  body?: unknown;
  config?: { greeting?: string; target?: string };
}

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

/** The one piece of logic both surfaces share, so the route and the tool cannot drift apart. */
export function greet(config: HandlerContext['config'], name: unknown): { greeting: string; message: string } {
  const greeting = text(config?.greeting) || 'hello';
  const who = text(name) || text(config?.target) || 'world';
  return { greeting, message: `${greeting}, ${who}` };
}

/** GET /api/plugins/example/hello?name=... */
export function hello(ctx: HandlerContext) {
  return greet(ctx.config, ctx.query?.name);
}

/** MCP tool oracle_example_hello: the arguments arrive in `body`. */
export function helloTool(ctx: HandlerContext) {
  const args = (ctx.body ?? {}) as { name?: unknown };
  return greet(ctx.config, args.name);
}
