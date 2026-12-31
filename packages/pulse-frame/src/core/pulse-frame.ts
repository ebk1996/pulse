export type RpcHandler<TInput, TOutput> = (
  input: TInput,
  ctx: { req: Request }
) => Promise<TOutput> | TOutput;

export function createRpcRouter(routes: Record<string, RpcHandler<any, any>>) {
  return async function handleRpc(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const name = url.pathname.replace(/^\/ __rpc\//.replace(' ', ''), '');
    const handler = routes[name];
    if (!handler) return new Response("Not Found", { status: 404 });

    const body = req.method === "POST" ? await req.json() : {};
    const data = await handler(body, { req });
    return Response.json({ ok: true, data });
  };
}

export function renderShellStream(opts: {
  title: string;
  bodyHtml: string;
  islands: Array<{ id: string; src: string; props: unknown }>;
}): ReadableStream<Uint8Array> {
  const enc = new TextEncoder();
  const manifest = JSON.stringify(opts.islands);

  return new ReadableStream({
    start(controller) {
      controller.enqueue(
        enc.encode(
          `<!doctype html><html lang="en"><head><meta charset="utf-8"/>` +
            `<meta name="viewport" content="width=device-width,initial-scale=1"/>` +
            `<title>${opts.title}</title></head><body><div id="app">${opts.bodyHtml}</div>`
        )
      );
      controller.enqueue(
        enc.encode(
          `<script type="application/json" id="__pulse_islands__">${manifest}</script>` +
            `<script type="module" src="/__pulse/boot.js"></script></body></html>`
        )
      );
      controller.close();
    },
  });
}
