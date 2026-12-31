# Usage

```ts
import { RopeBuffer } from '../src/engine/buffer';

const buf = new RopeBuffer('const x = 1;');
buf.applyEdit(10, 11, '2');
buf.undo();
```
