import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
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
  const { practiceSnapshot, relationshipSnapshot } = JSON.parse(readFileSync(snapshot, 'utf8'));
  const operations = ['library_info', 'search_references', 'get_reference'];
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
    const expectedNames = [...operations];
    if (practiceSnapshot) expectedNames.push('search_practices', 'get_practice');
    if (relationshipSnapshot) expectedNames.push('search_relationships', 'get_relationship', 'get_source');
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
      operations.push('search_practices');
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
    if (relationshipSnapshot) {
      const { snapshotId, relationships, sources } = relationshipSnapshot;
      const available = relationships.filter((record) => record.available);
      const source = sources.find((record) => record.available);
      const anchor = available[0]?.to ?? { id: item.id, recordRevision: item.recordRevision };
      const incoming = available.filter(({ to }) => to.id === anchor.id)
        .sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
      const result = await call('search_relationships', {
        snapshotId, anchorId: anchor.id, anchorRevision: anchor.recordRevision, direction: 'incoming', limit: 1,
      });
      const cursorIsExpected = incoming.length > 1 ? typeof result.data.nextCursor === 'string' : result.data.nextCursor === null;
      if (result.snapshotId !== snapshotId || result.librarySnapshotId !== info.snapshotId
        || !isDeepStrictEqual(result.data.anchor, anchor)
        || result.coverage.relationships.declared !== relationships.length
        || result.coverage.relationships.available !== available.length
        || result.coverage.sources.declared !== sources.length
        || result.coverage.sources.available !== sources.filter((record) => record.available).length
        || !cursorIsExpected) {
        throw new Error('Relationship search metadata differs from the selected prepared snapshot');
      }
      operations.push('search_relationships');
      const [example] = incoming;
      const expectedItems = example ? [{
        id: example.id, relationshipRevision: example.relationshipRevision, from: example.from,
        to: example.to, relation: example.relation, scope: example.scope,
      }] : [];
      if (!isDeepStrictEqual(result.data.items, expectedItems)) {
        throw new Error('Relationship search results differ from the selected prepared snapshot');
      }
      if (example) {
        const { id, relationshipRevision } = example;
        const detail = await call('get_relationship', { id, revision: relationshipRevision, snapshotId });
        const { author, status, basis, ...returned } = detail.data.relationship;
        const { available, basis: expectedBasis, ...expected } = example;
        const boundBasis = expectedBasis.map((entry) => !entry.sourceRefId ? entry : {
          ...entry, sourceAvailability: sources.some((candidate) => candidate.id === entry.sourceRefId && candidate.available)
            ? 'available' : 'unavailable',
        });
        if (detail.snapshotId !== snapshotId || !isDeepStrictEqual(returned, expected)
          || !isDeepStrictEqual(basis, boundBasis) || author.name !== 'Impact to Funding'
          || author.role !== 'library_editor' || status !== 'candidate_interpretation') {
          throw new Error('Relationship detail differs from the selected prepared snapshot');
        }
        operations.push('get_relationship');
      }
      if (source) {
        const detail = await call('get_source', { id: source.id, snapshotId });
        const { available, ...expected } = source;
        if (detail.snapshotId !== snapshotId || !isDeepStrictEqual(detail.data.source, expected)) {
          throw new Error('Source details differ from the selected prepared snapshot');
        }
        operations.push('get_source');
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
