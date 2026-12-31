# Pulse Workspace Daemon

An in-memory workspace session manager for document versions and diagnostics.

- Sessions require a unique ID and one or more absolute workspace roots.
- Open-document and diagnostic paths must resolve lexically under a configured root.
- Document versions and diagnostic fields are validated.
- Sessions can be closed to release in-memory state.

The current path checks use Node path normalization; they do not resolve filesystem symlinks. A real filesystem adapter must perform realpath checks and enforce OS permissions. No persistence, authentication, LSP server, or remote RPC transport is included.
