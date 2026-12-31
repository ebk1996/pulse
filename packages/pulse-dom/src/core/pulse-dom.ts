type Subscriber = () => void;
type ReactiveEffect = Subscriber & { deps: Set<Set<Subscriber>>; active: boolean };

export interface Signal<T> {
  (): T;
  set(next: T): void;
  peek(): T;
}

let currentEffect: ReactiveEffect | null = null;
const nodeCleanups = new WeakMap<Node, Set<() => void>>();

function trackCleanup(node: Node, cleanup: () => void): void {
  let cleanups = nodeCleanups.get(node);
  if (!cleanups) {
    cleanups = new Set();
    nodeCleanups.set(node, cleanups);
  }
  cleanups.add(cleanup);
}

export function signal<T>(initial: T): Signal<T> {
  let value = initial;
  const subscribers = new Set<Subscriber>();

  const read = () => {
    if (currentEffect) {
      subscribers.add(currentEffect);
      currentEffect.deps.add(subscribers);
    }
    return value;
  };
  read.peek = () => value;
  read.set = (next: T) => {
    if (Object.is(value, next)) return;
    value = next;
    for (const subscriber of [...subscribers]) subscriber();
  };
  return read;
}

export function effect(fn: Subscriber): () => void {
  const run = (() => {
    if (!run.active) return;
    for (const dependency of run.deps) dependency.delete(run);
    run.deps.clear();
    const previous = currentEffect;
    currentEffect = run;
    try {
      fn();
    } finally {
      currentEffect = previous;
    }
  }) as ReactiveEffect;
  run.deps = new Set();
  run.active = true;
  run();
  return () => {
    if (!run.active) return;
    run.active = false;
    for (const dependency of run.deps) dependency.delete(run);
    run.deps.clear();
  };
}

export type Child = Node | string | number | boolean | null | undefined | Signal<unknown> | Child[];

export function dispose(node: Node): void {
  for (const child of [...node.childNodes]) dispose(child);
  const cleanups = nodeCleanups.get(node);
  if (cleanups) {
    for (const cleanup of cleanups) cleanup();
    cleanups.clear();
    nodeCleanups.delete(node);
  }
}

export function el(
  tag: string,
  props: Record<string, unknown> | null,
  ...children: Child[]
): HTMLElement {
  const node = document.createElement(tag);

  if (props) {
    for (const [key, value] of Object.entries(props)) {
      if (key.startsWith("on") && typeof value === "function") {
        const eventName = key.slice(2).toLowerCase();
        const handler = value as EventListener;
        node.addEventListener(eventName, handler);
        trackCleanup(node, () => node.removeEventListener(eventName, handler));
      } else if (typeof value === "function" && "peek" in value) {
        const reactiveValue = value as Signal<unknown>;
        trackCleanup(node, effect(() => {
          const current = reactiveValue();
          if (node instanceof HTMLInputElement && key === "value") {
            node.value = String(current ?? "");
          } else if (node instanceof HTMLInputElement && key === "checked") {
            node.checked = Boolean(current);
          } else if (current === false || current == null) {
            node.removeAttribute(key);
          } else {
            node.setAttribute(key, current === true ? "" : String(current));
          }
        }));
      } else if (value !== false && value != null) {
        node.setAttribute(key, value === true ? "" : String(value));
      }
    }
  }

  const append = (item: Child): void => {
    if (item == null || typeof item === "boolean") return;
    if (Array.isArray(item)) {
      item.forEach(append);
      return;
    }
    if (typeof item === "function" && "peek" in item) {
      const reactiveValue = item as Signal<unknown>;
      const text = document.createTextNode("");
      node.appendChild(text);
      trackCleanup(node, effect(() => {
        text.data = String(reactiveValue() ?? "");
      }));
      return;
    }
    node.appendChild(item instanceof Node ? item : document.createTextNode(String(item)));
  };

  children.forEach(append);
  return node;
}
