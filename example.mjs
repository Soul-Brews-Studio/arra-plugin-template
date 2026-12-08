// example.mjs: the page module (Workspace > Example, /map?view=example). Studio mounts it with { el, host, api, options }.
// It draws DOM only and never sets innerHTML: every string from the server goes in as a text node.
const BASE = '/api/plugins/example';

export function mountExample(ctx) {
  const root = document.createElement('div');
  const title = document.createElement('h1');
  title.textContent = 'Example';
  const out = document.createElement('p');
  out.textContent = 'loading…';
  root.append(title, out);
  ctx.el.append(root);
  ctx.host?.title?.({ title: 'Example', meta: 'template' });

  let disposed = false;
  fetch(`${BASE}/hello`)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then((data) => { if (!disposed) out.textContent = String(data.message); })
    .catch((e) => { if (!disposed) out.textContent = `could not load: ${e.message}`; });
  return { dispose() { disposed = true; root.remove(); } };
}

// Studio imports the module and calls default.mount(ctx); the returned { dispose } runs when the page unmounts.
export default { name: 'example', mount: (ctx) => mountExample(ctx) };
