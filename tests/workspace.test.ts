import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CapabilityPluginHost } from "../packages/pulse-editor-plugin-host/src/host/plugin-host.js";
import { WorkspaceDaemon } from "../packages/pulse-editor-workspace-daemon/src/daemon/workspace-daemon.js";
import { signal, effect } from "../packages/pulse-dom/src/core/pulse-dom.js";
import { RopeBuffer } from "../packages/pulse-editor-engine/src/engine/buffer.js";
import { createRpcRouter, renderShellStream } from "../packages/pulse-frame/src/core/pulse-frame.js";

test("plugin host denies capabilities not in the manifest", async () => {
  const host = new CapabilityPluginHost();
  host.registerCapabilityHandler("fs:read", async () => "ok");
  await assert.rejects(host.loadPlugin(
    { id: "sample", version: "1", capabilities: [], budgetMs: 100 },
    async (ctx) => { await ctx.call("fs:read", "readText", {}); }
  ), /denied capability/);
});

test("plugin host validates manifests and duplicate IDs", async () => {
  const host = new CapabilityPluginHost();
  const manifest = { id: "sample", version: "1", capabilities: [], budgetMs: 100 };
  await host.loadPlugin(manifest, () => {});
  await assert.rejects(host.loadPlugin(manifest, () => {}), /already registered/);
  await assert.rejects(host.loadPlugin({ ...manifest, id: "bad id" }, () => {}), /Invalid plugin id/);
  await assert.rejects(host.loadPlugin({ ...manifest, id: "timeout", budgetMs: 0 }, () => {}), /budgetMs/);
});

test("plugin host aborts an over-budget capability handler", async () => {
  const host = new CapabilityPluginHost();
  let aborted = false;
  host.registerCapabilityHandler("lsp:query", async (_action, _payload, signal) => {
    await new Promise<void>((_resolve, reject) => signal.addEventListener("abort", () => {
      aborted = true;
      reject(new Error("aborted"));
    }, { once: true }));
  });
  await assert.rejects(host.loadPlugin(
    { id: "slow", version: "1", capabilities: ["lsp:query"], budgetMs: 5 },
    async (ctx) => { await ctx.call("lsp:query", "diagnostics", {}); }
  ));
  assert.equal(aborted, true);
});

test("workspace daemon validates roots and constrains document paths", () => {
  const daemon = new WorkspaceDaemon();
  const root = mkdtempSync(join(tmpdir(), "pulse-workspace-"));
  try {
    assert.throws(() => daemon.createSession("bad", ["relative"]), /absolute paths/);
    daemon.createSession("test-session", [root]);
    assert.throws(() => daemon.createSession("test-session", [root]), /already exists/);
    daemon.syncDocument("test-session", join(root, "src", "main.ts"), 1);
    assert.throws(() => daemon.syncDocument("test-session", join(root, "..", "outside.ts"), 1), /outside/);
    daemon.publishDiagnostics("test-session", join(root, "src", "main.ts"), [{
      file: "", line: 0, column: 0, severity: "error", message: "Broken", source: "ts"
    }]);
    assert.equal(daemon.snapshot("test-session")?.openFileCount, 1);
    assert.equal(daemon.snapshot("test-session")?.diagnosticsCount, 1);
    assert.equal(daemon.closeSession("test-session"), true);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("Pulse effects update and unsubscribe cleanly", () => {
  const count = signal(0);
  let observed = -1;
  let calls = 0;
  const stop = effect(() => { observed = count(); calls += 1; });
  count.set(1);
  assert.equal(observed, 1);
  assert.equal(calls, 2);
  stop();
  count.set(2);
  assert.equal(observed, 1);
  assert.equal(calls, 2);
});

test("RopeBuffer supports edit, undo, redo and search", () => {
  const buffer = new RopeBuffer("hello world");
  buffer.applyEdit(6, 11, "pulse");
  assert.equal(buffer.toString(), "hello pulse");
  assert.deepEqual(buffer.search("pulse"), [6]);
  assert.equal(buffer.undo(), true);
  assert.equal(buffer.toString(), "hello world");
  assert.equal(buffer.redo(), true);
  assert.equal(buffer.toString(), "hello pulse");
});

test("RPC router validates route, method and JSON", async () => {
  const rpc = createRpcRouter({ echo: async (input) => input });
  const ok = await rpc(new Request("https://example.test/__rpc/echo", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ value: 1 })
  }));
  assert.equal(ok.status, 200);
  assert.deepEqual(await ok.json(), { ok: true, data: { value: 1 } });
  assert.equal((await rpc(new Request("https://example.test/__rpc/missing", { method: "POST", body: "{}" }))).status, 404);
  assert.equal((await rpc(new Request("https://example.test/__rpc/echo", { method: "GET" }))).status, 405);
  assert.equal((await rpc(new Request("https://example.test/__rpc/echo", { method: "POST", body: "{" }))).status, 400);
});

test("RPC router hides internal handler errors", async () => {
  const rpc = createRpcRouter({ fail: async () => { throw new Error("private detail"); } });
  const response = await rpc(new Request("https://example.test/__rpc/fail", { method: "POST", body: "{}" }));
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { ok: false, error: "RPC handler failed." });
});

test("shell renderer escapes title and script manifest values", async () => {
  const stream = renderShellStream({
    title: "<NOVA>",
    bodyHtml: "<main>trusted</main>",
    islands: [{ id: "hero", src: "/assets/hero.js", props: { label: "</script><script>alert(1)</script>" } }]
  });
  const html = await new Response(stream).text();
  assert.match(html, /&lt;NOVA&gt;/);
  assert.ok(html.includes(String.fromCharCode(92) + "u003c/script"));
  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
  assert.throws(() => renderShellStream({
    title: "bad", bodyHtml: "", islands: [{ id: "x", src: "https://evil.test/x.js", props: {} }]
  }), /same-origin/);
});
