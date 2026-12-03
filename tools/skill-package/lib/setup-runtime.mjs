import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { commandEnvironment, prepareRuntimeSource } from './runtime-source.mjs';

export { checkRuntimeSource, prepareRuntimeSnapshot } from './runtime-source.mjs';

// `itf setup` keeps its historical behaviour: the prepared clone also installs
// dev dependencies, because the setup probe resolves the MCP client from it.
export function prepareRuntime(root, commit, localSource = null) {
  return prepareRuntimeSource(root, commit, { localSource, includeDev: true });
}

export async function probeRuntime(root, snapshot, expectedCommit, nodeExecutable = process.execPath) {
  return checkLibraryStdio({
    server: path.join(root, 'mcp/server.mjs'), snapshot, expectedCommit, cwd: root, nodeExecutable,
    clientRequire: createRequire(path.join(root, 'mcp/package.json')),
    clientInfo: { name: 'itf-setup-check', version: '0.4.0' },
  });
}

export async function checkLibraryStdio({ server, snapshot, expectedCommit, cwd,
  nodeExecutable = process.execPath, clientRequire, clientInfo }) {
  const { Client } = await import(pathToFileURL(clientRequire.resolve('@modelcontextprotocol/client')).href);
  const { StdioClientTransport } = await import(pathToFileURL(clientRequire.resolve('@modelcontextprotocol/client/stdio')).href);
  const practiceSnapshot = JSON.parse(readFileSync(snapshot, 'utf8')).practiceSnapshot;
  const operations = ['library_info', 'search_references', 'get_reference'];
  if (practiceSnapshot) operations.push('search_practices');
  const client = new Client(clientInfo, { versionNegotiation: { mode: 'legacy' } });
  const transport = new StdioClientTransport({ command: nodeExecutable,
    args: [server, '--snapshot', snapshot], cwd, stderr: 'pipe',
    env: commandEnvironment() });
  // Drain diagnostics without copying source text or local paths into the result.
  transport.stderr?.on('data', () => {});
  const options = { timeout: 5000, signal: AbortSignal.timeout(20000) };
  try {
    await client.connect(transport, options);
    const { tools } = await client.listTools(undefined, options);
    const names = tools.map((tool) => tool.name).sort();
    const expectedNames = practiceSnapshot ? [...operations, 'get_practice'] : [...operations];
    if (JSON.stringify(names) !== JSON.stringify(expectedNames.sort())) {
      throw new Error('Unexpected library tool inventory');
    }
    async function call(name, args = {}) {
      const response = await client.callTool({ name, arguments: args }, options);
      const payload = response.structuredContent;
      if (response.isError || payload?.status !== 'ok' || payload.sourceRevision !== expectedCommit) {
        throw new Error('Library operation did not return the selected source');
      }
      return payload;
    }
    const info = await call('library_info');
    const found = await call('search_references', { limit: 1, snapshotId: info.snapshotId });
    const item = found.data.items[0];
    if (!item) throw new Error('Prepared library has no readable reference');
    const detail = await call('get_reference', {
      id: item.id, revision: item.recordRevision, snapshotId: info.snapshotId,
    });
    if (detail.snapshotId !== info.snapshotId || found.snapshotId !== info.snapshotId) {
      throw new Error('Library snapshot changed during the check');
    }
    if (practiceSnapshot) {
      const snapshotId = practiceSnapshot.snapshotId;
      const practices = await call('search_practices', { snapshotId, limit: 1 });
      const available = practiceSnapshot.records.filter((record) => record.available);
      const exercise = practices.data.items[0];
      if (practices.snapshotId !== snapshotId || practices.coverage.availableRecords !== available.length
        || Boolean(exercise) !== (available.length > 0)) {
        throw new Error('Practice coverage differs from the selected prepared snapshot');
      }
      if (exercise) {
        const practice = await call('get_practice', { id: exercise.id, revision: exercise.recordRevision, snapshotId });
        const returned = practice.data.record;
        const expected = available.find((record) => record.id === exercise.id);
        if (practice.snapshotId !== snapshotId || !expected || returned.id !== expected.id
          || returned.recordRevision !== expected.recordRevision
          || returned.tasksMarkdown !== expected.tasksMarkdown || returned.tasksSha256 !== expected.tasksSha256
          || returned.answersMarkdown !== expected.answersMarkdown || returned.answersSha256 !== expected.answersSha256) {
          throw new Error('Practice text differs from the selected prepared snapshot');
        }
        operations.push('get_practice');
      }
    }
    return { status: 'passed', transport: 'stdio', sourceCommit: expectedCommit,
      snapshotId: info.snapshotId, tools: names, operations,
      hostConnection: 'not_checked', modelRun: false };
  } finally {
    await client.close();
    await transport.close();
  }
}
