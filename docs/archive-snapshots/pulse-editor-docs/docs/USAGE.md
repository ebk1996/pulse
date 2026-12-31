# NOVA Fleet Usage

- Keep buffers and undo/redo deterministic in `RopeBuffer`.
- Gate extensions with explicit capabilities and timeouts in `CapabilityPluginHost`.
- Share workspace state across local, Docker, and remote SSH/WireGuard targets via `WorkspaceDaemon`.
