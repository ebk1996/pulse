interface IslandSpec {
  id: string;
  src: string;
  props: unknown;
}

const specs: IslandSpec[] = JSON.parse(
  document.getElementById("__pulse_islands__")?.textContent ?? "[]"
);

const io = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const host = entry.target as HTMLElement;
      io.unobserve(host);
      const spec = specs.find((s) => s.id === host.dataset.islandId);
      if (!spec) continue;
      import(spec.src).then((mod) => mod.mount?.(host, spec.props));
    }
  },
  { rootMargin: "200px" }
);

for (const spec of specs) {
  const host = document.querySelector(`[data-island-id="${spec.id}"]`);
  if (host) io.observe(host);
}
