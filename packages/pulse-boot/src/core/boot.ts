interface IslandSpec {
  id: string;
  src: string;
  props: unknown;
}

function readManifest(): IslandSpec[] {
  const node = document.getElementById("__pulse_islands__");
  if (!node?.textContent) return [];
  try {
    const parsed: unknown = JSON.parse(node.textContent);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    return parsed.filter((item): item is IslandSpec => {
      if (!item || typeof item !== "object") return false;
      const candidate = item as Partial<IslandSpec>;
      if (typeof candidate.id !== "string" || !/^[A-Za-z0-9_-]{1,80}$/.test(candidate.id)) return false;
      if (typeof candidate.src !== "string" || !candidate.src.trim()) return false;
      if (seen.has(candidate.id)) return false;
      let url: URL;
      try { url = new URL(candidate.src, location.href); } catch { return false; }
      if (url.origin !== location.origin || !["http:", "https:"].includes(url.protocol)) return false;
      seen.add(candidate.id);
      return true;
    });
  } catch (error) {
    console.error("Pulse island manifest is invalid:", error);
    return [];
  }
}

const specs = readManifest();
const byId = new Map(specs.map((spec) => [spec.id, spec]));
const mounted = new WeakSet<HTMLElement>();

async function mountIsland(host: HTMLElement): Promise<void> {
  if (mounted.has(host)) return;
  mounted.add(host);
  const spec = byId.get(host.dataset.islandId ?? "");
  if (!spec) return;
  try {
    const moduleUrl = new URL(spec.src, location.href);
    const module = await import(moduleUrl.href);
    if (typeof module.mount !== "function") throw new Error("Island module must export mount(host, props).");
    await module.mount(host, spec.props);
    host.dataset.islandState = "ready";
  } catch (error) {
    host.dataset.islandState = "error";
    host.dispatchEvent(new CustomEvent("pulse:island-error", { detail: error }));
    console.error("Pulse island failed to hydrate:", spec.id, error);
  }
}

const hosts = [...document.querySelectorAll<HTMLElement>("[data-island-id]")];
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const host = entry.target as HTMLElement;
      observer.unobserve(host);
      void mountIsland(host);
    }
  }, { rootMargin: "200px" });
  hosts.forEach((host) => observer.observe(host));
} else {
  hosts.forEach((host) => void mountIsland(host));
}
