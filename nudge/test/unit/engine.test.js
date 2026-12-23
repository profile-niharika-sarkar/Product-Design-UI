import { describe, it } from 'vitest';
import suite from '../../src/diagnostics/suite.js';

// The same checks the app runs under "Data & diagnostics", so the browser and CI cannot drift apart.
for (const group of [...new Set(suite.tests.map(t => t.group))]) {
  describe(group, () => { for (const t of suite.tests.filter(x => x.group === group)) it(t.name, () => t.fn()); });
}
