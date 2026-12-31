# Usage

```ts
import { WorkspaceDaemon } from '../src/daemon/workspace-daemon';

const daemon = new WorkspaceDaemon();
const s = daemon.createSession('nova', ['/workspace/nova-fleet']);
daemon.syncDocument(s.id, 'src/index.ts', 1);
```
