# Pulse — NOVA Modular Developer Engine

Pulse is a collection of small, independently testable components for progressive web UI hydration, reactive DOM updates, editor state, plugin capability mediation, workspace metadata and local model fine-tuning workflows.

The source archives have been promoted into a component workspace. This is an engineering foundation, not yet a single end-user IDE or a production plugin sandbox.

## Component map

| Component | Source path | Responsibility |
|---|---|---|
| PulseBoot | packages/pulse-boot | Lazy-load same-origin UI islands near the viewport |
| PulseDOM | packages/pulse-dom | Small signal/effect reactive DOM helpers with explicit disposal |
| PulseFrame | packages/pulse-frame | Minimal RPC router and streamed HTML shell |
| Editor Engine | packages/pulse-editor-engine | Text buffer, edit history and search |
| Plugin Host | packages/pulse-editor-plugin-host | Capability allowlist and bounded host calls |
| Workspace Daemon | packages/pulse-editor-workspace-daemon | In-memory workspace sessions, open-document versions and diagnostics |
| PulseForge LLM | packages/pulse-forge-llm | Python LoRA SFT, adapter merge and perplexity evaluation scripts |

## Install and validate the TypeScript workspace

Requirements: Node.js 20 or newer and npm.

```bash
npm install
npm run typecheck
npm test
```

GitHub Actions runs strict TypeScript checks, Node test cases and Python syntax compilation. Model training is not run in CI because it requires model downloads, accelerator hardware and potentially private Hugging Face credentials.

## Component usage

### PulseDOM

Use signals for reactive values and effects for DOM updates. Call dispose(node) before permanently removing a tree that owns effects or event handlers.

```ts
import { signal, effect, el, dispose } from "./packages/pulse-dom/src/core/pulse-dom.js";

const count = signal(0);
const button = el("button", { onClick: () => count.set(count.peek() + 1) }, "Count: ", count);
const stop = effect(() => console.log("Count is", count()));
document.body.appendChild(button);
// Before removing the node:
stop();
dispose(button);
button.remove();
```

### PulseBoot and PulseFrame

PulseFrame renders a server-provided HTML shell and a JSON island manifest. PulseBoot validates the manifest, lazily imports same-origin modules when their host enters the viewport, and falls back to eager hydration when IntersectionObserver is unavailable.

Only trusted, sanitized bodyHtml should be passed to renderShellStream. Island module URLs must be same-origin. The manifest is escaped for script context to prevent script-tag breakout.

### Plugin Host

Plugin manifests declare capabilities such as fs:read, fs:write, lsp:query, net:localhost and exec:sandbox. A plugin can call only capabilities granted in its manifest. Host handlers receive an AbortSignal and each capability call has a bounded time budget.

**Security boundary:** this is a capability gate, not an OS process or VM sandbox. Plugin entry code runs in the same JavaScript realm. Do not load untrusted plugin code directly. The timeout can stop the caller waiting and signal a handler; a handler must honor AbortSignal to stop its own work.

### Workspace Daemon

The workspace daemon stores in-memory sessions and checks absolute file paths against configured workspace roots before recording open documents or diagnostics. These checks are lexical path checks; a real filesystem adapter must also resolve symlinks and enforce OS permissions.

### Editor Engine

RopeBuffer currently uses a simple flat string backing store with undo/redo and search. It is a functional MVP, not yet a balanced rope implementation or a high-performance large-file engine.

## PulseForge LLM

PulseForge contains a Python package for supervised fine-tuning with LoRA adapters, adapter merging and perplexity evaluation. The supplied config targets Qwen2.5-Coder-7B-Instruct and requires substantial accelerator memory. The current scripts implement LoRA, not QLoRA; no model weights are included.

See [packages/pulse-forge-llm/README.md](packages/pulse-forge-llm/README.md). Review model licenses and dataset rights before training or redistributing weights. Do not commit Hugging Face tokens or private model credentials.

## Security and operational limitations

- No production plugin process isolation, syscall sandbox or untrusted-code execution boundary.
- No persistent workspace storage, multi-tenant auth or remote RPC server.
- Workspace path checks in this in-memory daemon do not replace filesystem-level realpath and permission checks.
- PulseFrame is a minimal router; applications must add authentication, authorization, rate limits, CSRF/origin protections and observability.
- The shell renderer trusts bodyHtml; pass sanitized, trusted HTML only.
- No complete IDE, browser engine, editor language server, or model-weight distribution is provided by this repository.

## NOVA integration

- [NOVA Fleet](https://fleet.novacode.win/)
- [Pulse product page](https://fleet.novacode.win/pulse/)
- [Pulse Forge LLM page](https://fleet.novacode.win/pulse-forge/)
- [NOVA Engineering Resource Library](https://fleet.novacode.win/resource-library/)
- [Source repository](https://github.com/ebk1996/pulse)

## License

See [LICENSE](./LICENSE). Review separate upstream licenses for any model, dataset or third-party source you use with PulseForge.
