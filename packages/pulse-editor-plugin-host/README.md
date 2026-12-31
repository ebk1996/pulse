# Pulse Capability Plugin Host

The plugin host checks each requested capability against the plugin manifest and routes allowed calls to registered host handlers. Handlers receive an AbortSignal and each call is bounded by the manifest budget.

**Not a sandbox:** plugin entry functions run in the same JavaScript realm as the host. This package does not isolate processes, VMs, filesystem access, or arbitrary code execution. Do not load untrusted plugin code directly. A handler must honor its AbortSignal to stop its own work after a timeout.

Manifest IDs, versions, capabilities and time budgets are validated. Duplicate plugin IDs are rejected.
