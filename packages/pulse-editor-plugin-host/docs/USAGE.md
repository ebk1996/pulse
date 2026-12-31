# Usage

```ts
import { CapabilityPluginHost } from '../src/host/plugin-host';

const host = new CapabilityPluginHost();
host.registerCapabilityHandler('fs:read', async (_act, payload) => payload);
```
