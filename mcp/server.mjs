import { readFileSync } from 'node:fs';
import { Server, ProtocolError, ProtocolErrorCode } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { Library } from './library.mjs';
import { PracticeLibrary, PRACTICE_TOOLS } from './practices.mjs';
import { TOOLS, PRACTICE_SCHEMAS } from './schemas.mjs';

const args = process.argv.slice(2);
if (args.length !== 2 || args[0] !== '--snapshot' || !args[1]) {
  console.error('Usage: node mcp/server.mjs --snapshot PREPARED_SNAPSHOT_FILE');
  process.exitCode = 1;
} else {
  let library;
  let practices;
  try {
    const loaded = JSON.parse(readFileSync(args[1], 'utf8'));
    const { practiceSnapshot, ...legacy } = loaded;
    library = new Library(legacy);
    if (Object.hasOwn(loaded, 'practiceSnapshot')) {
      try {
        practices = new PracticeLibrary(practiceSnapshot, legacy.sourceRevision);
      } catch {
        console.error('Prepared practice snapshot is invalid. Practice tools will return snapshot_unavailable.');
        practices = new PracticeLibrary();
      }
    }
  } catch {
    // No local path, query, credential or raw source/parser exception in diagnostics.
    console.error('Prepared snapshot unavailable or invalid. All library tools will return snapshot_unavailable.');
    library = new Library(null);
  }
  const tools = practices ? [...TOOLS, ...PRACTICE_SCHEMAS] : TOOLS;
  serveStdio(() => {
    const server = new Server({ name: 'itf-reference-library', version: '0.1.0' }, { capabilities: { tools: {} } });
    server.setRequestHandler('tools/list', async () => ({ tools }));
    server.setRequestHandler('tools/call', async (request) => {
      const { name, arguments: toolArgs = {} } = request.params;
      if (!tools.some((tool) => tool.name === name)) {
        throw new ProtocolError(ProtocolErrorCode.InvalidParams, 'Unknown library tool.');
      }
      const payload = PRACTICE_TOOLS.includes(name) ? practices.call(name, toolArgs) : library.call(name, toolArgs);
      return {
        content: [{ type: 'text', text: JSON.stringify(payload) }],
        structuredContent: payload, isError: payload.status === 'error',
      };
    });
    return server;
  });
}
