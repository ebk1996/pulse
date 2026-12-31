# PulseDOM Usage

```ts
import { signal, el } from '../src/core/pulse-dom';

const count = signal(0);
const view = el('button', { onClick: () => count.set(count.peek() + 1) }, 'Count: ', count);
document.body.appendChild(view);
```
