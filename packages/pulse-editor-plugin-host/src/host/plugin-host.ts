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

export class CapabilityPluginHost {
  private manifests = new Map<string, PluginManifest>();
  private handlers = new Map<string, (action: string, payload: unknown) => Promise<unknown>>();

  registerCapabilityHandler(
    capability: Capability,
    fn: (action: string, payload: unknown) => Promise<unknown>
  ): void {
    this.handlers.set(capability, fn);
  }

  async loadPlugin(manifest: PluginManifest, entry: PluginModule): Promise<void> {
    this.manifests.set(manifest.id, manifest);
    const allowed = new Set(manifest.capabilities);

    const ctx: PluginContext = {
      call: async <T>(capability: Capability, action: string, payload: unknown): Promise<T> => {
        if (!allowed.has(capability)) {
          throw new Error(`Plugin ${manifest.id} denied capability: ${capability}`);
        }
        const handler = this.handlers.get(capability);
        if (!handler) {
          throw new Error(`No host handler registered for capability: ${capability}`);
        }

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), manifest.budgetMs);
        try {
          return (await handler(action, payload)) as T;
        } finally {
          clearTimeout(timer);
        }
      },
    };

    await entry(ctx);
  }
}
