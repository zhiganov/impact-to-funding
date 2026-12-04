import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tocToMermaid, tocToText } from '../toc-mermaid.mjs';

const examples = JSON.parse(readFileSync(new URL('../examples/valid.json', import.meta.url), 'utf8'));
const mapleDesk = examples.find(({ record }) => record.$type === 'org.itfti.theoryOfChange').record;
const snapshot = readFileSync(new URL('./fixtures/maple-desk.mmd', import.meta.url), 'utf8');

test('Maple Desk matches the design snapshot with generated node ids', () => {
  assert.equal(tocToMermaid(mapleDesk), snapshot);
});

test('top-to-bottom direction changes only the header', () => {
  assert.equal(tocToMermaid(mapleDesk, { direction: 'TD' }), snapshot.replace('flowchart LR', 'flowchart TD'));
});

test('directions other than LR or TD are rejected', () => {
  for (const direction of ['TB', 'LR\nflowchart TD', null]) {
    assert.throws(() => tocToMermaid(mapleDesk, { direction }), /expected LR or TD/);
  }
});

test('quotes, brackets, ampersands, hashes, HTML and newlines stay inside the node label', () => {
  const record = structuredClone(mapleDesk);
  record.nodes[0].label = 'Forms ["A & B"] #quot;\n<img src=x onerror=alert(1)>';
  const diagram = tocToMermaid(record);
  assert.equal(
    diagram.split('\n')[3],
    '  n0["Forms [#34;A #38; B#34;] #35;quot#59; #60;img src=x onerror=alert(1)#62;"]:::activity',
  );
  assert.equal(diagram.split('\n').length, snapshot.split('\n').length);
});

test('the accessible title escapes source delimiters and flattens line breaks', () => {
  const record = {
    ...mapleDesk,
    title: 'Maple & "#1"\r\n<Desk>\rforms\nby\u2028the\u2029council\u0085this\vyear\f; 100%',
  };
  const diagram = tocToMermaid(record);
  assert.equal(
    diagram.split('\n')[1],
    '  accTitle: Maple #38; #34;#35;1#34; #60;Desk#62; forms by the council this year #59; 100#37;',
  );
  assert.equal(diagram.split('\n').slice(2).join('\n'), snapshot.split('\n').slice(2).join('\n'));
});

test('both formats reject author node ids with invalid characters or lengths', () => {
  for (const id of ['bad_id', 'UPPER', 'with spaces', 'trailing\n', '', 'a'.repeat(33)]) {
    const record = structuredClone(mapleDesk);
    record.nodes[0].id = id;
    assert.throws(() => tocToMermaid(record), /Invalid node id/);
    assert.throws(() => tocToText(record), /Invalid node id/);
  }
});

test('both formats reject a duplicate node id', () => {
  const record = { ...mapleDesk, nodes: [...mapleDesk.nodes, mapleDesk.nodes[0]] };
  assert.throws(() => tocToMermaid(record), /Duplicate node id: workshops/);
  assert.throws(() => tocToText(record), /Duplicate node id: workshops/);
});

test('both formats reject links with a missing endpoint', () => {
  for (const endpoint of ['from', 'to']) {
    const record = { ...mapleDesk, links: [{ ...mapleDesk.links[0], [endpoint]: 'absent' }] };
    assert.throws(() => tocToMermaid(record), /missing node absent/);
    assert.throws(() => tocToText(record), /missing node absent/);
  }
});

test('both formats reject links from a node to itself', () => {
  const record = { ...mapleDesk, links: [{ ...mapleDesk.links[0], to: 'workshops' }] };
  assert.throws(() => tocToMermaid(record), /Self-link at node: workshops/);
  assert.throws(() => tocToText(record), /Self-link at node: workshops/);
});

test('unknown support is dotted and labelled not assessed, including for a condition', () => {
  const record = structuredClone(mapleDesk);
  record.links[0].support = 'constructor';
  record.links[4].support = 'future-value';
  const diagram = tocToMermaid(record);
  assert.ok(diagram.includes('  n0 -.->|"not assessed"| n2\n'));
  assert.ok(diagram.includes('  n3 -.->|"condition, not assessed"| n4\n'));
  assert.ok(tocToText(record).includes('council forms. Not assessed.'));
});

test('unknown node kinds use the plain activity style', () => {
  const record = structuredClone(mapleDesk);
  record.nodes[0].kind = 'future-kind';
  assert.equal(tocToMermaid(record), snapshot);
});

test('text gives one line per link, with optional details and evidence titles', () => {
  const lines = tocToText(mapleDesk).split('\n');
  assert.equal(lines.length, mapleDesk.links.length);
  assert.equal(
    lines[0],
    'Weekly drop-in workshops → Residents get help with council forms. Supported. '
    + 'How: people bring forms and get help on the spot. '
    + 'Assumes: people can reach the workshops; volunteers know the forms. '
    + 'Evidence: Attendance log (January to June), Workshop notes.',
  );
  assert.equal(
    lines[4],
    'Council keeps the same application process → Residents complete applications on their own. Condition, not assessed.',
  );
});

test('text skips missing and blank details and keeps author text on one line', () => {
  const record = structuredClone(mapleDesk);
  record.nodes[2].label = 'Residents get help\nwith council forms';
  record.links[0].mechanism = ' \r\n ';
  record.links[0].assumptions = [];
  record.links[0].evidence = [{ title: '\u2028 ', url: 'https://example.org/maple-desk' }];
  const lines = tocToText(record).split('\n');
  assert.equal(lines.length, mapleDesk.links.length);
  assert.equal(lines[0], 'Weekly drop-in workshops → Residents get help with council forms. Supported.');
  assert.equal(lines[2], 'Residents get help with council forms → Residents complete applications on their own. Insufficient.');
});
