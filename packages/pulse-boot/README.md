# PulseBoot

PulseBoot reads the island manifest rendered by PulseFrame, validates unique IDs and same-origin module URLs, then lazily imports an island when its host approaches the viewport. Browsers without IntersectionObserver receive eager hydration. Failed imports are marked on the host and emit a pulse:island-error event.

Only same-origin, trusted modules should be listed in the manifest. The module must export mount(host, props). The boot loader does not sandbox component code.
