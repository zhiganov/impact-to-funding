import { createRequire } from 'node:module';
import { checkLibraryStdio } from '../skill-package/lib/setup-runtime.mjs';

// The release-runtime counterpart of the setup probe. The MCP client stays a
// build-time dependency: it resolves from this package's own node_modules, never
// from the built folder. The server under test comes from the built output.
export function probeRuntimeFolder(options) {
  return checkLibraryStdio({
    ...options, clientRequire: createRequire(import.meta.url),
    clientInfo: { name: 'itf-runtime-build-check', version: '0.1.0' },
  });
}
