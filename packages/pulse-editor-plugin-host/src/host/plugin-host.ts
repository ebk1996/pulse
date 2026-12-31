export type Capability = "fs:read" | "fs:write" | "lsp:query" | "net:localhost" | "exec:sandbox";

export interface PluginManifest {
  id: string;
  version: string;
  capabilities: Capability[];
  budgetMs: number;
}

export interface PluginContext {
  call<T>(capability: Capability, action: string, payload: unknown): Promise<T>;
}

export type PluginModule = (ctx: PluginContext) => Promise<void> | void;
export type CapabilityHandler = (
  action: string,
  payload: unknown,
  signal: AbortSignal
) => Promise<unknown>;

const knownCapabilities = new Set<Capability>([
  "fs:read", "fs:write", "lsp:query", "net:localhost", "exec:sandbox",
]);

function validateManifest(manifest: PluginManifest): void {
  if (!/^[a-z0-9][a-z0-9._-]{1,63}$/i.test(manifest.id)) {
    throw new Error("Invalid plugin id.");
  }
  if (!manifest.version || manifest.version.length > 64) {
    throw new Error("Invalid plugin version.");
  }
  if (!Number.isInteger(manifest.budgetMs) || manifest.budgetMs < 1 || manifest.budgetMs > 60000) {
    throw new Error("Plugin budgetMs must be an integer between 1 and 60000.");
  }
  if (!Array.isArray(manifest.capabilities) ||
      manifest.capabilities.some((capability) => !knownCapabilities.has(capability)) ||
      new Set(manifest.capabilities).size !== manifest.capabilities.length) {
    throw new Error("Plugin capabilities must be unique, supported capability names.");
  }
}

export class CapabilityPluginHost {
  private manifests = new Map<string, PluginManifest>();
  private handlers = new Map<Capability, CapabilityHandler>();

  registerCapabilityHandler(capability: Capability, fn: CapabilityHandler): void {
    if (!knownCapabilities.has(capability)) throw new Error("Unsupported capability.");
    this.handlers.set(capability, fn);
  }

  async loadPlugin(manifest: PluginManifest, entry: PluginModule): Promise<void> {
    validateManifest(manifest);
    if (this.manifests.has(manifest.id)) {
      throw new Error(`Plugin already registered: ${manifest.id}`);
    }
    const allowed = new Set(manifest.capabilities);

    const ctx: PluginContext = {
      call: async <T>(capability: Capability, action: string, payload: unknown): Promise<T> => {
        if (!allowed.has(capability)) {
          throw new Error(`Plugin ${manifest.id} denied capability: ${capability}`);
        }
        if (typeof action !== "string" || !action.trim() || action.length > 128) {
          throw new Error("Capability action must be a non-empty string of at most 128 characters.");
        }
        const handler = this.handlers.get(capability);
        if (!handler) {
          throw new Error(`No host handler registered for capability: ${capability}`);
        }

        const controller = new AbortController();
        let timer: ReturnType<typeof setTimeout> | undefined;
        const timeout = new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            controller.abort();
            reject(new Error(`Capability call exceeded ${manifest.budgetMs}ms budget.`));
          }, manifest.budgetMs);
        });
        try {
          return await Promise.race([
            handler(action, payload, controller.signal) as Promise<T>,
            timeout,
          ]);
        } finally {
          if (timer !== undefined) clearTimeout(timer);
        }
      },
    };

    // Plugin entry code runs in this JS realm; this host is a capability gate,
    // not a process or VM sandbox. Do not load untrusted plugin code directly.
    await entry(ctx);
    this.manifests.set(manifest.id, { ...manifest, capabilities: [...manifest.capabilities] });
  }
}
