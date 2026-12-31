export type RpcHandler<TInput, TOutput> = (
  input: TInput,
  ctx: { req: Request }
) => Promise<TOutput> | TOutput;

const RPC_PREFIX = "/__rpc/";
const MAX_RPC_BODY_BYTES = 1024 * 1024;

export function createRpcRouter(routes: Record<string, RpcHandler<unknown, unknown>>) {
  const routeEntries = new Map(Object.entries(routes));
  return async function handleRpc(req: Request): Promise<Response> {
    const url = new URL(req.url);
    if (!url.pathname.startsWith(RPC_PREFIX)) return new Response("Not Found", { status: 404 });
    if (req.method !== "POST") return new Response("Method Not Allowed", { status: 405, headers: { Allow: "POST" } });

    let name: string;
    try { name = decodeURIComponent(url.pathname.slice(RPC_PREFIX.length)); }
    catch { return new Response("Bad Request", { status: 400 }); }
    if (!name || name.includes("/") || name.includes("\\")) return new Response("Not Found", { status: 404 });

    const handler = routeEntries.get(name);
    if (!handler) return new Response("Not Found", { status: 404 });

    const contentLength = Number(req.headers.get("content-length") ?? "0");
    if (Number.isFinite(contentLength) && contentLength > MAX_RPC_BODY_BYTES) {
      return new Response("Payload Too Large", { status: 413 });
    }

    let body: unknown;
    try { body = await req.json(); }
    catch { return new Response("Invalid JSON", { status: 400 }); }

    try {
      const data = await handler(body, { req });
      return Response.json({ ok: true, data });
    } catch {
      return Response.json({ ok: false, error: "RPC handler failed." }, { status: 500 });
    }
  };
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]!);
}

function safeScriptJson(value: unknown): string {
  return JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (char) => ({
    "<": "\\u003c", ">": "\\u003e", "&": "\\u0026",
    "\u2028": "\\u2028", "\u2029": "\\u2029",
  })[char]!);
}

export function renderShellStream(opts: {
  title: string;
  bodyHtml: string;
  islands: Array<{ id: string; src: string; props: unknown }>;
}): ReadableStream<Uint8Array> {
  const seen = new Set<string>();
  for (const island of opts.islands) {
    if (!/^[A-Za-z0-9_-]{1,80}$/.test(island.id) || seen.has(island.id)) {
      throw new Error("Island ids must be unique and use only letters, numbers, underscore or hyphen.");
    }
    if (typeof island.src !== "string" || !island.src.trim() ||
        island.src.startsWith("//") || /^[a-z]+:/i.test(island.src)) {
      throw new Error("Island module source must be a same-origin relative or root-relative path.");
    }
    seen.add(island.id);
  }
  const enc = new TextEncoder();
  const manifest = safeScriptJson(opts.islands);

  return new ReadableStream({
    start(controller) {
      controller.enqueue(enc.encode(
        `<!doctype html><html lang="en"><head><meta charset="utf-8"/>` +
        `<meta name="viewport" content="width=device-width,initial-scale=1"/>` +
        `<title>${escapeHtml(opts.title)}</title></head><body><div id="app">${opts.bodyHtml}</div>`
      ));
      controller.enqueue(enc.encode(
        `<script type="application/json" id="__pulse_islands__">${manifest}</script>` +
        `<script type="module" src="/__pulse/boot.js"></script></body></html>`
      ));
      controller.close();
    },
  });
}
