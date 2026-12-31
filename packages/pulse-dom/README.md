# PulseDOM

A small reactive DOM helper built around signals and effects.

- signal(initial) creates a readable/writable reactive value.
- effect(fn) reruns when signals read by fn change and returns a disposer.
- el(tag, props, ...children) creates DOM elements with signal-aware attributes/children and event handlers.
- dispose(node) tears down reactive subscriptions and event listeners owned by a node tree.

Call both the effect disposer and dispose(node) before removing a tree permanently. PulseDOM does not provide a virtual DOM, hydration engine, component scheduler, or automatic cleanup when external code removes a node.

See the root [Pulse README](../../README.md) for examples and security boundaries.
