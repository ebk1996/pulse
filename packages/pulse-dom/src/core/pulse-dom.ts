type Subscriber = () => void;

export interface Signal<T> {
  (): T;
  set(next: T): void;
  peek(): T;
}

let currentEffect: Subscriber | null = null;

export function signal<T>(initial: T): Signal<T> {
  let value = initial;
  const subs = new Set<Subscriber>();

  const read = () => {
    if (currentEffect) subs.add(currentEffect);
    return value;
  };
  read.peek = () => value;
  read.set = (next: T) => {
    if (Object.is(value, next)) return;
    value = next;
    for (const fn of [...subs]) fn();
  };
  return read;
}

export function effect(fn: Subscriber): () => void {
  const run = () => {
    const prev = currentEffect;
    currentEffect = run;
    try {
      fn();
    } finally {
      currentEffect = prev;
    }
  };
  run();
  return () => {};
}

export type Child = Node | string | number | boolean | null | undefined | Signal<unknown>;

export function el(
  tag: string,
  props: Record<string, unknown> | null,
  ...children: Child[]
): HTMLElement {
  const node = document.createElement(tag);

  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (k.startsWith("on") && typeof v === "function") {
        node.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
      } else if (typeof v === "function" && "peek" in v) {
        const sig = v as Signal<unknown>;
        effect(() => {
          const val = sig();
          if (k === "value" && node instanceof HTMLInputElement) node.value = String(val ?? "");
          else if (val === false || val == null) node.removeAttribute(k);
          else node.setAttribute(k, val === true ? "" : String(val));
        });
      } else if (v !== false && v != null) {
        node.setAttribute(k, v === true ? "" : String(v));
      }
    }
  }

  const append = (item: Child) => {
    if (item == null || typeof item === "boolean") return;
    if (typeof item === "function" && "peek" in item) {
      const sig = item as Signal<unknown>;
      const text = document.createTextNode("");
      node.appendChild(text);
      effect(() => {
        text.data = String(sig() ?? "");
      });
      return;
    }
    if (Array.isArray(item)) {
      item.forEach(append);
      return;
    }
    node.appendChild(item instanceof Node ? item : document.createTextNode(String(item)));
  };

  children.forEach(append);
  return node;
}
