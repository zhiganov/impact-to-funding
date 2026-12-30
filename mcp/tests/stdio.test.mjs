import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client, ProtocolError, ProtocolErrorCode } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import Ajv from 'ajv';
import { createPracticeSnapshot } from '../practices.mjs';
import { createRelationshipSnapshot, RELATION_VERSION } from '../relationships.mjs';
import { RELATIONSHIP_SCHEMAS } from '../schemas.mjs';
import { checkLibraryStdio } from '../../tools/skill-package/lib/setup-runtime.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SERVER = fileURLToPath(new URL('../server.mjs', import.meta.url));
const PREPARE = fileURLToPath(new URL('../prepare.mjs', import.meta.url));
const SOURCE_REVISION = execFileSync('git', ['commit-tree', execFileSync('git', ['write-tree'], {
  cwd: ROOT, encoding: 'utf8', timeout: 5000,
}).trim(), '-p', 'HEAD', '-m', 'Disposable library test tree'], {
  cwd: ROOT, encoding: 'utf8', timeout: 5000,
  env: { ...process.env, GIT_AUTHOR_NAME: 'ItF Test', GIT_AUTHOR_EMAIL: 'test@example.invalid',
    GIT_COMMITTER_NAME: 'ItF Test', GIT_COMMITTER_EMAIL: 'test@example.invalid' },
}).trim();
const CONTRACT_VERSION = 'itf.library/0.1-draft';
const TOOL_NAMES = ['get_reference', 'library_info', 'search_references'];
const WITH_PRACTICES = ['get_practice', 'get_reference', 'library_info', 'search_practices', 'search_references'];
const ALL_FAMILIES = [...WITH_PRACTICES, ...RELATIONSHIP_SCHEMAS.map(({ name }) => name)].sort();
const BOUNDS = {
  queryCodePoints: 240, queryTokens: 8, defaultPageSize: 10, maxPageSize: 25,
  maxDocumentBytes: 131072, snapshotIdCharacters: 256, cursorCharacters: 1024,
  recordIdCharacters: 64,
};
const MODES = [
  { era: 'legacy', options: { versionNegotiation: { mode: 'legacy' } } },
  { era: 'modern', options: { versionNegotiation: {
    mode: { pin: '2026-07-28' }, probe: { timeoutMs: 3000, maxRetries: 0 },
  } } },
];
const normalise = (value) => value.normalize('NFKC').trim().toLowerCase();
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');

function sourceBytes(path) {
  return execFileSync('git', ['show', `${SOURCE_REVISION}:${path}`], {
    cwd: ROOT, timeout: 5000, maxBuffer: 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'],
  });
}

async function withServer(t, snapshotPath, cwd, mode, check) {
  const client = new Client({ name: 'itf-stdio-contract-test', version: '0.1.0' }, mode.options);
  const transport = new StdioClientTransport({
    command: process.execPath, args: [SERVER, '--snapshot', snapshotPath], cwd, stderr: 'pipe',
  });
  let stderr = '';
  let pid;
  transport.stderr.on('data', (chunk) => { stderr += chunk.toString('utf8'); });
  const wire = [];
  try {
    await client.connect(transport, { timeout: 3000, signal: t.signal });
    pid = transport.pid;
    assert.ok(Number.isInteger(pid) && pid > 0, 'a separate normal server process was spawned');
    assert.equal(client.getProtocolEra(), mode.era);
    const version = client.getNegotiatedProtocolVersion();
    if (mode.era === 'modern') assert.equal(version, '2026-07-28');
    else assert.match(version, /^2025-\d{2}-\d{2}$/);
    // Observe actual incoming JSON-RPC, before the SDK consumes resultType.
    // Keep the official base transport (modern negotiation uses a disposable sibling).
    const receive = transport.onmessage;
    transport.onmessage = (message) => {
      wire.push(structuredClone(message));
      receive(message);
    };
    t.diagnostic(JSON.stringify({ era: mode.era, negotiatedWireVersion: version,
      clientOptions: mode.options, requestTimeoutMs: 3000, serverCwdOutsideRepository: true }));
    await check({ client, wire, stderr: () => stderr, options: { timeout: 3000, signal: t.signal } });
  } finally {
    pid ??= transport.pid;
    await client.close();
    // Covers a partially failed connect as well as the normal SDK close path.
    await transport.close();
    assert.equal(transport.pid, null);
    if (pid) assert.throws(() => process.kill(pid, 0), { code: 'ESRCH' }, 'owned server child exited');
    t.diagnostic(JSON.stringify({ era: mode.era, childExited: true, stderr }));
  }
}

async function discover(client, options, expectedTools = TOOL_NAMES) {
  const { tools } = await client.listTools(undefined, options);
  assert.deepEqual(tools.map((tool) => tool.name).sort(), expectedTools);
  const ajv = new Ajv({ allErrors: true, strict: false });
  return new Map(tools.map((tool) => {
    assert.equal(tool.inputSchema.type, 'object', `${tool.name} inputSchema is an object schema`);
    assert.equal(tool.inputSchema.additionalProperties, false);
    assert.equal(tool.outputSchema.type, 'object', `${tool.name} advertises structured output`);
    assert.equal(ajv.validateSchema(tool.inputSchema), true, ajv.errorsText());
    const validate = ajv.compile(tool.outputSchema);
    return [tool.name, validate];
  }));
}

async function application(client, validators, wire, mode, options, name, args, errorCode) {
  const offset = wire.length;
  const result = await client.callTool({ name, arguments: args }, options);
  const replies = wire.slice(offset).filter((message) => Object.hasOwn(message, 'result'));
  assert.equal(replies.length, 1, `${name} has one real wire result`);
  if (mode.era === 'modern') assert.equal(replies[0].result.resultType, 'complete');
  else assert.equal(Object.hasOwn(replies[0].result, 'resultType'), false);
  assert.equal(result.isError, Boolean(errorCode));
  const payload = result.structuredContent;
  assert.equal(typeof payload, 'object');
  assert.notEqual(payload, null);
  const validate = validators.get(name);
  assert.equal(validate(payload), true, `${name}: ${JSON.stringify(validate.errors)}`);
  assert.equal(result.content.length, 1);
  assert.equal(result.content[0].type, 'text');
  assert.deepEqual(JSON.parse(result.content[0].text), payload, 'text retains the entire application JSON');
  const version = {
    get_practice: 'itf.practice/0.1-draft',
    search_practices: 'itf.practice/0.1-draft',
    get_relationship: RELATION_VERSION,
    search_relationships: RELATION_VERSION,
    get_source: RELATION_VERSION,
  }[name] ?? CONTRACT_VERSION;
  assert.equal(payload.contractVersion, version);
  assert.match(payload.asOf, /^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/);
  assert.ok(Number.isFinite(Date.parse(payload.asOf)));
  if (errorCode) {
    assert.equal(payload.status, 'error');
    assert.equal(payload.error.code, errorCode);
    assert.equal(Object.hasOwn(payload, 'data'), false, 'application errors are not empty successes');
  } else {
    assert.equal(payload.status, 'ok');
    assert.equal(payload.sourceRevision, SOURCE_REVISION);
    if (version !== RELATION_VERSION) {
      assert.ok(payload.coverage.limitations.length > 0, 'even complete coverage retains caveats');
      assert.ok(payload.coverage.limitations.every((item) => typeof item === 'string' && item.length > 0));
    }
  }
  return payload;
}

async function protocolError(client, wire, options, request) {
  const offset = wire.length;
  await assert.rejects(client.request(request, options), (error) => {
    assert.ok(error instanceof ProtocolError, 'a true protocol error, not an application payload');
    assert.equal(error.code, ProtocolErrorCode.InvalidParams);
    return true;
  });
  const replies = wire.slice(offset).filter((message) => Object.hasOwn(message, 'error'));
  assert.equal(replies.length, 1, 'the protocol error came from the server');
  assert.equal(replies[0].error.code, ProtocolErrorCode.InvalidParams);
  assert.equal(Object.hasOwn(replies[0], 'result'), false);
}

test('prepared public snapshot works over official SDK stdio in legacy and modern eras', { timeout: 55000 }, async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'itf-stdio-'));
  try {
    const snapshotPath = join(directory, 'prepared.json');
    const preparation = JSON.parse(execFileSync(process.execPath, [PREPARE,
      '--revision', SOURCE_REVISION, '--output', snapshotPath], {
      cwd: directory, encoding: 'utf8', timeout: 10000, maxBuffer: 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
    }));
    assert.equal(preparation.sourceRevision, SOURCE_REVISION);
    assert.equal(preparation.declaredRecords, 12);
    assert.equal(preparation.availableRecords, 12);
    const snapshot = JSON.parse(await readFile(snapshotPath, 'utf8'));
    assert.equal(snapshot.snapshotId, preparation.snapshotId);
    // Independent expected committed bytes, read before tool calls; never fetch links.
    const expectedCase = sourceBytes('references/library/cases/ahmedabad-heat-action-plan.md');
    const expectedLenses = sourceBytes('references/library/lenses.md');
    t.diagnostic(JSON.stringify({ node: process.version, preparation, bounds: BOUNDS,
      limits: 'Local process/contract checks only; no host/model, browser, network, deployment or impact validation.' }));

    for (const mode of MODES) {
      await withServer(t, snapshotPath, directory, mode, async ({ client, wire, stderr, options }) => {
        const validators = await discover(client, options, ALL_FAMILIES);
        const call = (name, args = {}, code) => application(client, validators, wire, mode, options, name, args, code);
        const info = await call('library_info');
        assert.equal(info.snapshotId, snapshot.snapshotId);
        assert.equal(info.coverage.status, 'complete');
        assert.equal(info.coverage.declaredRecords, 12);
        assert.equal(info.coverage.availableRecords, 12);
        assert.equal(info.coverage.unavailableRecords, 0);
        assert.deepEqual(info.data.availableByKind, { case: 6, pattern: 3, lens: 3 });
        assert.deepEqual(info.data.bounds, BOUNDS);
        assert.equal(info.data.searchMode, 'literal_all_tokens_id_order');
        assert.equal(info.data.history, 'not_guaranteed');

        const query = '  ＴＨＥ  ';
        const expected = snapshot.records.filter((record) => record.available
          && normalise(`${record.title}\n${record.discoveryText}\n${record.contentMarkdown}`).includes('the'))
          .map((record) => record.id).sort();
        assert.ok(expected.length > 1);
        const first = await call('search_references', { query, limit: 1 });
        assert.deepEqual(first.data.items.map((item) => item.id), expected.slice(0, 1));
        assert.equal(typeof first.data.nextCursor, 'string');
        const second = await call('search_references', {
          query: 'the', limit: 1, cursor: first.data.nextCursor, snapshotId: first.snapshotId,
        });
        assert.deepEqual(second.data.items.map((item) => item.id), expected.slice(1, 2));
        assert.equal(second.snapshotId, first.snapshotId);
        const literal = await call('search_references', { query: '.*', limit: 1 });
        const literalIds = snapshot.records.filter((record) => record.available
          && normalise(`${record.title}\n${record.discoveryText}\n${record.contentMarkdown}`).includes('.*'))
          .map((record) => record.id).sort();
        assert.deepEqual(literal.data.items.map((item) => item.id), literalIds.slice(0, 1), 'not a regex');

        const detail = await call('get_reference', { id: 'C001', revision: 1, snapshotId: first.snapshotId });
        assert.equal(detail.data.record.id, 'C001');
        assert.equal(detail.data.record.recordRevision, 1);
        assert.equal(detail.data.record.contentScope, 'record_document');
        assert.deepEqual(detail.data.record.coLocatedIds, ['C001']);
        assert.equal(detail.data.record.contentMarkdown, expectedCase.toString('utf8'));
        assert.equal(detail.data.record.contentSha256, hash(expectedCase));
        for (const id of ['L001', 'L002', 'L003']) {
          const lens = await call('get_reference', { id, revision: 1, snapshotId: first.snapshotId });
          assert.equal(lens.data.record.id, id);
          assert.equal(lens.data.record.contentScope, 'shared_document');
          assert.deepEqual(lens.data.record.coLocatedIds, ['L001', 'L002', 'L003']);
          assert.equal(lens.data.record.anchor, { L001: 'l001--doughnut-economics', L002: 'l002--planetary-boundaries',
            L003: 'l003--eat-lancet-planetary-health-diet' }[id]);
          assert.equal(lens.data.record.contentMarkdown, expectedLenses.toString('utf8'));
          assert.equal(lens.data.record.contentSha256, hash(expectedLenses));
        }

        await call('search_references', { query: ' \t ' }, 'invalid_arguments');
        await call('search_references', { query: 'private-query-canary', unexpected: true }, 'invalid_arguments');
        await call('library_info', { unexpected: 'private-query-canary' }, 'invalid_arguments');
        await call('library_info', { contractVersion: 'itf.library/999' }, 'unsupported_version');
        await call('get_reference', {}, 'invalid_arguments');
        await call('get_reference', { id: 'C999999' }, 'not_found');
        await call('get_reference', { id: 'C001', revision: 2 }, 'revision_unavailable');
        for (const name of TOOL_NAMES) {
          await call(name, { ...(name === 'get_reference' ? { id: 'C001' } : {}),
            snapshotId: 'unavailable-snapshot-canary' }, 'snapshot_unavailable');
        }
        await call('search_references', { query: 'the', limit: 2,
          cursor: first.data.nextCursor, snapshotId: first.snapshotId }, 'invalid_cursor');
        await call('search_references', { query: 'the', limit: 1,
          cursor: first.data.nextCursor }, 'invalid_arguments');

        const batch = await call('search_practices', { query: 'Ｎｅｃｅｓｓａｒｙ Ｔａｎｇｌｅ', limit: 1 });
        const binding = { snapshotId: batch.snapshotId, limit: 1, query: 'necessary tangle' };
        assert.notEqual(batch.snapshotId, info.snapshotId);
        assert.deepEqual(batch.coverage, {
          status: 'complete', declaredRecords: 3, availableRecords: 3, unavailableRecords: 0,
          limitations: ['Coverage describes this selected exercise batch, not the whole source pack.'],
        });
        const next = await call('search_practices', { ...binding, cursor: batch.data.nextCursor });
        const last = await call('search_practices', { ...binding, cursor: next.data.nextCursor });
        assert.equal(last.data.nextCursor, null);
        const summaries = [batch, next, last].map((page) => page.data.items[0]);
        const exercises = [
          ['evaluation-and-reflexivity', 'fa4a4183b52128643be8b6beb2455cf4b0231195', 4, 3],
          ['participative-inquiry', '87ad3cbe61c8847b4aff92742da45c463222f38d', 4, 2],
          ['transposing-theory', 'cea28d4454e6a1607cacea6af43d18dec08fb51b', 3, 2],
        ];
        assert.deepEqual(summaries.map((item) => item.id), exercises.map(([slug]) => `practice:tangle:${slug}`));
        for (const [index, [slug, blob, steps, checks]] of exercises.entries()) {
          const { id, recordRevision } = summaries[index];
          const { data: { record } } = await call('get_practice', { id, revision: recordRevision, snapshotId: batch.snapshotId });
          assert.equal(record.source.commit, '57f264f607231ad1f2f50773bb21899962d2577c');
          assert.equal(record.source.blob, blob);
          assert.match(record.source.pinnedUrl, new RegExp(`/${record.source.commit}/.*${slug}/index\\.html$`));
          assert.equal(record.source.curator, 'Benjamin P Taylor');
          assert.equal(record.rights.licence, 'CC BY-SA 4.0');
          for (const part of ['tasks', 'answers']) {
            const bytes = sourceBytes(`mcp/practice-content/${slug}-${part}.md`);
            assert.equal(record[`${part}Markdown`], bytes.toString('utf8'));
            assert.equal(record[`${part}Sha256`], hash(bytes));
          }
          assert.equal([...record.answersMarkdown.matchAll(/^### Compare your work for step /gm)].length, steps);
          assert.equal([...record.answersMarkdown.matchAll(/^### Answer and reasoning /gm)].length, checks);
          assert.match(record.answersMarkdown, /^### Compare your repair$/m);
          assert.match(record.answersMarkdown, /^### Compare the changed case$/m);
          assert.match(record.tasksMarkdown, /^## Review the process, not just the score$/m);
          assert.doesNotMatch(record.tasksMarkdown, /^### (?:Compare |Answer and reasoning )/m);
          assert.deepEqual(record.relationship.to, { id, recordRevision, sourceCommit: record.source.commit, blob });
          assert.equal(record.relationship.type, 'inspired_by');
          assert.equal(record.relationship.from.id, 'P003');
          assert.equal(record.relationship.from.recordRevision, 1);
          assert.match(record.relationship.from.documentUrl, /\/a75d6967676ff759b3692fec0c00cec7efba9e9d\/references\/library\//);
          assert.equal(record.relationship.from.snapshotId, undefined);
        }
        const exact = { id: summaries[0].id, snapshotId: batch.snapshotId };
        const empty = await call('search_practices', { query: 'no-such-practice-topic' });
        assert.deepEqual(empty.data, { items: [], nextCursor: null });
        await call('search_practices', { ...binding, query: 'inquiry', cursor: batch.data.nextCursor }, 'invalid_cursor');
        await call('search_practices', { query: 'test', contractVersion: CONTRACT_VERSION }, 'unsupported_version');
        await call('get_practice', { ...exact, revision: 2 }, 'revision_unavailable');
        await call('get_practice', { ...exact, snapshotId: info.snapshotId }, 'snapshot_unavailable');
        await call('get_practice', { ...exact, id: 'practice:tangle:not-declared' }, 'not_found');
        await call('get_reference', { id: 'P003', snapshotId: batch.snapshotId }, 'snapshot_unavailable');

        const incoming = { anchorId: 'P001', anchorRevision: 1, direction: 'incoming' };
        const page = await call('search_relationships', { ...incoming, limit: 1 });
        assert.equal(page.librarySnapshotId, info.snapshotId);
        assert.notEqual(page.snapshotId, info.snapshotId);
        assert.notEqual(page.snapshotId, batch.snapshotId);
        assert.deepEqual(page.coverage, {
          relationships: { status: 'complete', declared: 18, available: 18 },
          sources: { status: 'complete', declared: 11, available: 11 },
        });
        assert.equal(page.data.items[0].id, 'R001');
        const continued = { ...incoming, snapshotId: page.snapshotId, limit: 1, cursor: page.data.nextCursor };
        assert.equal((await call('search_relationships', continued)).data.items[0].id, 'R002');
        for (const change of [{ anchorId: 'P002' }, { direction: 'outgoing' }, { relation: 'informs' }, { limit: 2 }]) {
          await call('search_relationships', { ...continued, ...change }, 'invalid_cursor');
        }
        await call('search_relationships', { ...incoming, anchorRevision: 2 }, 'revision_unavailable');
        await call('search_relationships', { ...continued, snapshotId: batch.snapshotId }, 'snapshot_unavailable');
        await call('search_relationships', { ...incoming, contractVersion: CONTRACT_VERSION }, 'unsupported_version');

        const challenges = await call('search_relationships', { ...incoming, relation: 'challenges' });
        const [challenge] = challenges.data.items;
        assert.deepEqual(challenge.from, { id: 'C003', recordRevision: 1 });
        assert.deepEqual(challenge.to, { id: 'P001', recordRevision: 1 });
        assert.equal(challenge.relation, 'challenges');
        const relationship = (await call('get_relationship', { id: challenge.id,
          revision: challenge.relationshipRevision, snapshotId: page.snapshotId })).data.relationship;
        assert.equal(relationship.author.name, 'Impact to Funding');
        assert.match(relationship.scope, /stronger extrapolation/);
        const [basis] = relationship.basis;
        assert.equal(basis.sourceAvailability, 'available');
        const { data: { source } } = await call('get_source', { id: basis.sourceRefId, snapshotId: page.snapshotId });
        assert.deepEqual(source.record, challenge.from);
        assert.equal(source.anchor, basis.anchor);
        assert.equal(source.role, 'randomised_evaluation');
        assert.match(source.work.revision, /Working Paper 22746, October 2016/);
        assert.match(source.inspectedMaterial, /Tables 3 and 5/);
        assert.match(source.rights, /redistribution/);
        const delivery = await call('get_relationship', { id: 'R003', snapshotId: page.snapshotId });
        const workIds = delivery.data.relationship.basis.map((entry) => entry.sourceRefId);
        assert.deepEqual(workIds, ['SR006', 'SR009']);
        const process = (await call('get_source', { id: workIds[1], snapshotId: page.snapshotId })).data.source;
        assert.deepEqual(process.work, source.work);
        assert.equal(process.role, 'implementation_account');
        await call('get_relationship', { id: challenge.id, revision: 2 }, 'revision_unavailable');
        assert.deepEqual((await call('search_relationships', { ...incoming, direction: 'outgoing',
          relation: 'challenges' })).data.items, []);
        assert.equal((await call('search_relationships', { anchorId: 'P003' })).data.anchorCoverage, 'unmapped');
        const openssl = await call('search_relationships', { anchorId: 'C006', direction: 'outgoing' });
        assert.equal(openssl.data.anchorCoverage, 'mapped');
        assert.deepEqual(openssl.data.items.map(({ relation, to }) => [relation, to.id]), [['informs', 'P001'], ['informs', 'P002']]);
        assert.equal((await call('search_relationships', { anchorId: 'L001', direction: 'outgoing' })).data.items[0].relation, 'questions');
        await protocolError(client, wire, options, { method: 'tools/call',
          params: { name: 'not_a_library_tool', arguments: {} } });
        await protocolError(client, wire, options, { method: 'tools/call', params: { name: 42 } });
        assert.equal(stderr(), '', 'normal server does not log queries or local paths');
      });
    }

    const runtimeCheck = await checkLibraryStdio({
      server: SERVER, snapshot: snapshotPath, expectedCommit: SOURCE_REVISION, cwd: directory,
      clientRequire: createRequire(import.meta.url), clientInfo: { name: 'itf-prepared-runtime-test', version: '0.1.0' },
    });
    assert.deepEqual(runtimeCheck.tools, ALL_FAMILIES);
    assert.deepEqual(runtimeCheck.operations.toSorted(), ALL_FAMILIES);

    const { practiceSnapshot, relationshipSnapshot, ...legacy } = snapshot;
    const previousPath = join(directory, 'legacy.json');
    await writeFile(previousPath, JSON.stringify(legacy));
    const mode = MODES[0];
    await withServer(t, previousPath, directory, mode, async ({ client, wire, options }) => {
      const validators = await discover(client, options);
      const info = await application(client, validators, wire, mode, options, 'library_info', {});
      assert.equal(info.snapshotId, snapshot.snapshotId);
    });

    const mapping = JSON.parse(sourceBytes('mcp/practice-content/mapping.json'));
    const readMarkdown = (path) => sourceBytes(path).toString('utf8');
    const missing = 'practice:tangle:transposing-theory';
    const malformed = mapping.records.find((record) => record.id === 'practice:tangle:participative-inquiry');
    assert.throws(() => createPracticeSnapshot(SOURCE_REVISION, { ...mapping, sourceCommit: [mapping.sourceCommit] }, readMarkdown),
      /Invalid committed practice mapping/);
    malformed.blob = [malformed.blob];
    const partial = createPracticeSnapshot(SOURCE_REVISION, mapping, (path) =>
      path.includes('transposing-theory-answers') ? 'text differs from the pinned conversion' : readMarkdown(path));
    const partialPath = join(directory, 'partial-practices.json');
    await writeFile(partialPath, JSON.stringify({ ...legacy, practiceSnapshot: partial }));
    await withServer(t, partialPath, directory, mode, async ({ client, wire, options }) => {
      const validators = await discover(client, options, WITH_PRACTICES);
      const call = (name, args = {}, code) => application(client, validators, wire, mode, options, name, args, code);
      const result = await call('search_practices');
      assert.equal(result.coverage.status, 'partial');
      assert.equal(result.coverage.availableRecords, 1);
      assert.equal(result.coverage.unavailableRecords, 2);
      assert.notEqual(result.snapshotId, practiceSnapshot.snapshotId);
      await call('get_practice', { id: missing, snapshotId: result.snapshotId }, 'record_unavailable');
      await call('get_practice', { id: malformed.id, snapshotId: result.snapshotId }, 'record_unavailable');
      await call('search_practices', { snapshotId: practiceSnapshot.snapshotId }, 'snapshot_unavailable');
    });

    const corruptPath = join(directory, 'corrupt-practices.json');
    await writeFile(corruptPath, JSON.stringify({
      ...legacy, practiceSnapshot: { ...practiceSnapshot, sourceCommit: '0'.repeat(40) },
      relationshipSnapshot: { ...relationshipSnapshot, librarySnapshotId: 'wrong-reference-view' },
    }));
    await withServer(t, corruptPath, directory, mode, async ({ client, wire, options }) => {
      const validators = await discover(client, options, ALL_FAMILIES);
      const info = await application(client, validators, wire, mode, options, 'library_info', {});
      assert.equal(info.snapshotId, snapshot.snapshotId);
      await application(client, validators, wire, mode, options, 'search_practices', {}, 'snapshot_unavailable');
      await application(client, validators, wire, mode, options, 'search_relationships', { anchorId: 'P001' }, 'snapshot_unavailable');
    });

    const relationMapping = JSON.parse(sourceBytes('mcp/relationship-mapping.json'));
    relationMapping.mappingRevision = 'partial-fixture';
    // Same revision label but a note digest differs from the reviewed mapping.
    relationMapping.bindings.C001 = '0'.repeat(64);
    relationMapping.sources.find(({ id }) => id === 'SR006').work.locator = ['invalid'];
    delete relationMapping.relationships.find(({ id }) => id === 'R016').from;
    const partialRelationships = createRelationshipSnapshot(legacy, relationMapping);
    const partialRelationsPath = join(directory, 'partial-relationships.json');
    await writeFile(partialRelationsPath, JSON.stringify({ ...legacy, practiceSnapshot, relationshipSnapshot: partialRelationships }));
    await withServer(t, partialRelationsPath, directory, mode, async ({ client, wire, options }) => {
      const validators = await discover(client, options, ALL_FAMILIES);
      const call = (name, args = {}, code) => application(client, validators, wire, mode, options, name, args, code);
      const search = await call('search_relationships', { anchorId: 'P001', direction: 'incoming' });
      assert.notEqual(search.snapshotId, relationshipSnapshot.snapshotId);
      assert.equal(search.data.anchorCoverage, 'partial');
      assert.equal(search.coverage.relationships.available, 15);
      assert.equal(search.coverage.sources.available, 7);
      assert.ok(!search.data.items.some(({ id }) => id === 'R001'));
      const challenge = await call('get_relationship', { id: 'R004', snapshotId: search.snapshotId });
      assert.equal(challenge.data.relationship.basis[0].sourceAvailability, 'unavailable');
      const missingSource = await call('get_source', { id: 'SR006', snapshotId: search.snapshotId }, 'record_unavailable');
      assert.deepEqual(missingSource.coverage, search.coverage);
      const unresolvedAnchor = await call('search_relationships', { anchorId: 'P003' });
      assert.equal(unresolvedAnchor.data.anchorCoverage, 'partial');
      assert.deepEqual(unresolvedAnchor.data.items, []);
      await call('get_relationship', { id: 'R001' }, 'record_unavailable');
      await call('get_relationship', { id: 'R016' }, 'record_unavailable');
      await call('get_source', { id: 'SR999' }, 'not_found');
      await call('search_relationships', { anchorId: 'P001', snapshotId: relationshipSnapshot.snapshotId }, 'snapshot_unavailable');
      assert.equal((await call('library_info')).snapshotId, legacy.snapshotId);
      assert.equal((await call('search_practices')).snapshotId, practiceSnapshot.snapshotId);
    });

    const malformedPath = join(directory, 'private-artifact-malformed.json');
    await writeFile(malformedPath, '{malformed-private-artifact-canary', { flag: 'wx', mode: 0o600 });
    const unreadablePath = join(directory, 'private-artifact-unreadable.json');
    // The unused path reliably exercises a failed read, regardless of filesystem permission privileges.
    for (const path of [unreadablePath, malformedPath]) {
      for (const mode of MODES) {
        await withServer(t, path, directory, mode, async ({ client, wire, stderr, options }) => {
          const validators = await discover(client, options);
          for (const name of TOOL_NAMES) {
            const args = name === 'get_reference' ? { id: 'C001' }
              : name === 'search_references' ? { query: 'private-query-canary' } : {};
            const payload = await application(client, validators, wire, mode, options,
              name, args, 'snapshot_unavailable');
            assert.equal(Object.hasOwn(payload, 'snapshotId'), false, 'no snapshot was selected');
            assert.ok(!JSON.stringify(payload).includes(directory));
            assert.ok(!JSON.stringify(payload).includes('private-query-canary'));
          }
          assert.match(stderr(), /snapshot unavailable or invalid/i);
          for (const privateText of [directory, path, 'private-query-canary', 'private-artifact', 'SyntaxError', 'ENOENT']) {
            assert.ok(!stderr().includes(privateText), 'stderr does not expose paths, query or raw parser/read errors');
          }
        });
      }
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
