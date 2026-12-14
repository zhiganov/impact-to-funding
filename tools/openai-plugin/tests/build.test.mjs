import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { copySkill, listFiles, unresolvedLinks } from '../../plugin-build/shared.mjs';
import {
  createOpenAIPluginBuild, defaultSourceRoot, ICON_SOURCE, LISTING, manifestProblems, mcpManifest,
  pluginManifest, squareViewBox,
} from '../build.mjs';
import { defaultPrepare } from '../../plugin-build/shared.mjs';

const repositoryRoot = fileURLToPath(new URL('../../../', import.meta.url));
const skill = `---\nname: impact-to-funding\ndescription: "Fictional fixture skill"\nmetadata:\n  version: "9.9.9"\n---\n\nFictional instructions with [an example](examples/bar.md), [a tool guide](tools/widget/README.md) and [sources](SOURCES.md).\n`;
const squareIcon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><circle cx="32" cy="32" r="30"/></svg>\n';

// A fictional local source repository: the clone and source verification run
// for real against it. No network and no npm.
function sourceRepository(t, { docsLink = false, icon = squareIcon } = {}) {
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'itf-openai-source-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const command = (...args) => execFileSync('git', [
    '-c', 'user.name=Synthetic Fixture', '-c', 'user.email=fixture@example.invalid',
    '-c', 'commit.gpgSign=false', '-c', `core.hooksPath=${path.join(root, '.git', 'fixture-hooks')}`,
    '-C', root, ...args,
  ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 10000 });
  const write = (name, text) => {
    mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    writeFileSync(path.join(root, name), text);
  };
  write('SKILL.md', skill);
  write('LICENSE', 'Fixture licence.\n');
  write('LICENSE-CODE', 'Fixture MIT text.\n');
  write('PRIVACY.md', 'Fixture privacy note; see [the guide](docs/hosted.md#data).\n');
  write('SOURCES.md', 'Fixture sources note.\n');
  write('playbooks/guide.md', docsLink
    ? 'A guide that [still links docs](../docs/design-note.md).\n'
    : 'A guide with [an example](../examples/bar.md), [privacy](../PRIVACY.md) and [a tool guide](../tools/widget/README.md).\n');
  write('references/claims.md', 'Read [the MCP guide](../mcp/README.md) and [the playbook](../playbooks/guide.md#top).\n');
  write('assets/report.md', 'Fixture worksheet.\n');
  write('examples/bar.md', 'Fictional example; see [the design](../docs/design.md#why), [the guide](../tools/widget/README.md) and [above](#top).\n');
  write('docs/design.md', 'Fictional design note that the plugin leaves out.\n');
  write('docs/hosted.md', 'Fictional hosted guide.\n');
  write('tools/widget/README.md', 'Widget guide; see [the other tool](../other/README.md).\n');
  write('tools/other/README.md', 'Another tool the plugin leaves out.\n');
  write('mcp/README.md', 'Library MCP guide.\n');
  write('mcp/package.json', `${JSON.stringify({ name: 'itf-reference-library-mcp', version: '7.8.9', private: true }, null, 2)}\n`);
  write('mcp/package-lock.json', `${JSON.stringify({ name: 'itf-reference-library-mcp', lockfileVersion: 3, packages: { '': {} } }, null, 2)}\n`);
  if (icon) write(ICON_SOURCE, icon);
  command('init', '--quiet');
  command('add', '--all');
  command('commit', '--quiet', '-m', 'Fictional plugin source');
  command('remote', 'add', 'origin', 'https://github.com/zhiganov/impact-to-funding.git');
  return { root, commit: command('rev-parse', 'HEAD').trim() };
}

function fixture(t, overrides = {}, sourceOptions = {}) {
  const source = sourceRepository(t, sourceOptions);
  const output = realpathSync(mkdtempSync(path.join(tmpdir(), 'itf-openai-output-')));
  t.after(() => rmSync(output, { recursive: true, force: true }));
  const calls = { prepare: 0 };
  const build = createOpenAIPluginBuild({
    treeState: () => '',
    releaseCommit: () => ({ tag: 'v9.9.9', onMain: true }),
    prepare(clone, commit, options) {
      calls.prepare += 1;
      return defaultPrepare(clone, commit, options);
    },
    ...overrides,
  });
  return { source, output, build, calls };
}

function run(build, f, extra = {}) {
  return build({ commit: f.source.commit, output: f.output, source: f.source.root, ...extra });
}

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

test('the default source root is the repository containing the build tool', () => {
  assert.equal(defaultSourceRoot(), repositoryRoot);
});

test('the package has the portable layout: plugin.json, mcp.json, skills/impact-to-funding, assets', async (t) => {
  const f = fixture(t);
  const result = await run(f.build, f);
  assert.equal(result.status, 'built');
  assert.deepEqual(readdirSync(f.output).sort(), ['assets', 'mcp.json', 'plugin.json', 'provenance.json', 'skills']);
  assert.deepEqual(readdirSync(path.join(f.output, 'skills')), ['impact-to-funding']);
  assert.deepEqual(readdirSync(path.join(f.output, 'assets')), ['logo.svg']);
  for (const file of ['SKILL.md', 'playbooks/guide.md', 'references/claims.md', 'assets/report.md',
    'examples/bar.md', 'tools/widget/README.md', 'mcp/README.md', 'PRIVACY.md', 'SOURCES.md', 'LICENSE', 'LICENSE-CODE']) {
    assert.ok(existsSync(path.join(f.output, 'skills/impact-to-funding', file)), file);
  }
  // The skill keeps its own frontmatter, unchanged.
  assert.equal(readFileSync(path.join(f.output, 'skills/impact-to-funding/SKILL.md'), 'utf8'), skill);
  // No local runtime, docs, manager, hooks, apps or Codex-only manifest.
  for (const absent of ['library-runtime', 'skills/impact-to-funding/library-runtime', 'skills/impact-to-funding/docs', 'skills/impact-to-funding/tools/skill-package',
    'skills/impact-to-funding/tools/other', 'hooks', 'hooks.json', '.app.json', '.codex-plugin', '.claude-plugin']) {
    assert.ok(!existsSync(path.join(f.output, absent)), absent);
  }
  assert.ok(!listFiles(f.output).some((file) => /(^|\/)(\.app\.json|hooks\.json)$/.test(file)));
  assert.equal(result.deterministic, 'not-checked');
});

test('every relative link in the shipped Markdown resolves inside the package', async (t) => {
  const f = fixture(t);
  await run(f.build, f);
  assert.deepEqual(unresolvedLinks(f.output, listFiles(f.output)), []);
  const example = readFileSync(path.join(f.output, 'skills/impact-to-funding/examples/bar.md'), 'utf8');
  assert.match(example, new RegExp(`\\]\\(https://github\\.com/zhiganov/impact-to-funding/blob/${f.source.commit}/docs/design\\.md#why\\)`));
  assert.match(example, /\]\(\.\.\/tools\/widget\/README\.md\)/);
  assert.match(example, /\]\(#top\)/);
  const privacy = readFileSync(path.join(f.output, 'skills/impact-to-funding/PRIVACY.md'), 'utf8');
  assert.match(privacy, new RegExp(`blob/${f.source.commit}/docs/hosted\\.md#data`));
  const widget = readFileSync(path.join(f.output, 'skills/impact-to-funding/tools/widget/README.md'), 'utf8');
  assert.match(widget, new RegExp(`blob/${f.source.commit}/tools/other/README\\.md`));
});

test('the real skill content copies with every link resolving inside skills/impact-to-funding', (t) => {
  const target = realpathSync(mkdtempSync(path.join(tmpdir(), 'itf-openai-real-')));
  t.after(() => rmSync(target, { recursive: true, force: true }));
  copySkill({ clone: repositoryRoot, target, commit: '0'.repeat(40),
    rootDocuments: ['SKILL.md', 'LICENSE', 'LICENSE-CODE', 'PRIVACY.md', 'SOURCES.md'] });
  assert.deepEqual(unresolvedLinks(target, listFiles(target)), []);
  assert.ok(!existsSync(path.join(target, 'docs')));
});

test('a source that still links into docs/ is refused', async (t) => {
  const f = fixture(t, {}, { docsLink: true });
  await assert.rejects(run(f.build, f), /still links into docs/);
  assert.deepEqual(readdirSync(f.output), []);
});

test('a source commit without the icon is refused', async (t) => {
  const f = fixture(t, {}, { icon: null });
  await assert.rejects(run(f.build, f), /has no tools\/openai-plugin\/assets\/itf-seal\.svg/);
  assert.deepEqual(readdirSync(f.output), []);
});

test('a non-square icon is refused', async (t) => {
  const f = fixture(t, {}, { icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1824 1820"></svg>\n' });
  await assert.rejects(run(f.build, f), /not a square SVG/);
  assert.deepEqual(readdirSync(f.output), []);
});

test('plugin.json carries the approved listing wording exactly', async (t) => {
  const f = fixture(t);
  await run(f.build, f);
  const manifest = readJson(path.join(f.output, 'plugin.json'));
  const description = "Impact to Funding (ItF) helps you make claims that hold up, learn from others' work, and ask funders that fit. It keeps what you did apart from what it caused, checks claims against your evidence, and builds a support request from funders' own pages. With the connected ItFtI server, you can read impact profiles and prepare changes to your own.";
  assert.equal(manifest.$schema, 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json');
  assert.equal(manifest.name, 'itf');
  assert.equal(manifest.version, '9.9.9');
  assert.equal(manifest.description, description);
  assert.deepEqual(manifest.author, { name: 'Citizen Infrastructure' });
  assert.deepEqual(manifest.extensions['com.openai'].interface, {
    displayName: 'Impact to Funding',
    shortDescription: 'A credible case for support',
    longDescription: description,
    developerName: 'Citizen Infrastructure',
    category: 'Productivity',
    defaultPrompt: [
      'Help me write an impact profile for my project.',
      'Turn what my project has done into a theory of change.',
      'Which funders might fit my project, and are they open now?',
    ],
    logo: './assets/logo.svg',
    composerIcon: './assets/logo.svg',
    websiteURL: 'https://itfti.org',
    supportURL: 'https://github.com/zhiganov/impact-to-funding/issues',
    privacyPolicyURL: 'https://github.com/zhiganov/impact-to-funding/blob/main/PRIVACY.md',
  });
  assert.ok(!('termsOfServiceURL' in manifest.extensions['com.openai'].interface));
  assert.deepEqual(Object.keys(manifest.extensions), ['com.openai']);
});

test('the manifest stays inside OpenAI limits and declares no hooks, apps or inline servers', async (t) => {
  const f = fixture(t);
  await run(f.build, f);
  const manifest = readJson(path.join(f.output, 'plugin.json'));
  const mcp = readJson(path.join(f.output, 'mcp.json'));
  assert.deepEqual(manifestProblems(manifest, mcp, f.output), []);
  const ui = manifest.extensions['com.openai'].interface;
  assert.ok(manifest.description.length <= 4000 && ui.longDescription.length <= 4000);
  assert.ok(ui.displayName.length <= 30 && ui.shortDescription.length <= 30);
  assert.ok(ui.developerName.length <= 80);
  assert.ok(ui.defaultPrompt.length <= 3 && ui.defaultPrompt.every((prompt) => prompt.length <= 128));
  assert.ok(manifest.keywords.length <= 25);
  for (const key of ['hooks', 'apps', 'mcpServers', 'skills']) assert.ok(!(key in manifest), key);
  assert.ok(!JSON.stringify(manifest).includes('..'));
});

test('limit checks catch each kind of bad manifest', () => {
  const good = pluginManifest('1.2.3');
  assert.deepEqual(manifestProblems(good, mcpManifest()), []);
  const cases = [
    [(m) => { m.version = '1.2'; }, /semver/],
    [(m) => { m.description = 'x'.repeat(4001); }, /description/],
    [(m) => { m.keywords = Array.from({ length: 26 }, (_, i) => `k${i}`); }, /25 keywords/],
    [(m) => { m.hooks = {}; }, /declares hooks/],
    [(m) => { m.apps = {}; }, /declares apps/],
    [(m) => { m.extensions['com.openai'].interface.displayName = 'x'.repeat(31); }, /displayName/],
    [(m) => { m.extensions['com.openai'].interface.shortDescription = 'x'.repeat(31); }, /shortDescription/],
    [(m) => { m.extensions['com.openai'].interface.defaultPrompt.push('a fourth'); }, /defaultPrompt/],
    [(m) => { m.extensions['com.openai'].interface.defaultPrompt[0] = 'x'.repeat(129); }, /defaultPrompt/],
    [(m) => { m.extensions['com.openai'].interface.supportURL = 'http://example.invalid'; }, /supportURL/],
    [(m) => { m.extensions['com.openai'].interface.logo = '../logo.svg'; }, /logo/],
  ];
  for (const [mutate, pattern] of cases) {
    const manifest = structuredClone(good);
    mutate(manifest);
    assert.match(manifestProblems(manifest, mcpManifest()).join('\n'), pattern);
  }
  const two = mcpManifest();
  two.mcpServers.other = structuredClone(two.mcpServers.itfti);
  assert.match(manifestProblems(good, two).join('\n'), /exactly one server/);
  const keyed = mcpManifest();
  keyed.mcpServers.itfti.headers = { Authorization: 'Bearer x' };
  assert.match(manifestProblems(good, keyed).join('\n'), /headers/);
  const plain = mcpManifest();
  plain.mcpServers.itfti.extensions['com.openai'].auth.tokenUrl = 'http://mcp.itfti.org/mcp/token';
  assert.match(manifestProblems(good, plain).join('\n'), /tokenUrl/);
});

test('mcp.json declares the one hosted server with OAuth and dynamic client registration', async (t) => {
  const f = fixture(t);
  await run(f.build, f);
  const mcp = readJson(path.join(f.output, 'mcp.json'));
  assert.deepEqual(mcp, {
    $schema: 'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json',
    mcpServers: {
      itfti: {
        type: 'streamable-http',
        url: 'https://mcp.itfti.org/mcp',
        extensions: { 'com.openai': { auth: {
          type: 'oauth',
          authorizationUrl: 'https://mcp.itfti.org/mcp/authorize',
          tokenUrl: 'https://mcp.itfti.org/mcp/token',
          registrationUrl: 'https://mcp.itfti.org/mcp/register',
          client: { mode: 'dcr' },
        } } },
      },
    },
  });
  for (const url of [mcp.mcpServers.itfti.url, ...Object.values(mcp.mcpServers.itfti.extensions['com.openai'].auth).filter((v) => typeof v === 'string' && v.includes('://'))]) {
    assert.equal(new URL(url).protocol, 'https:');
  }
});

test('the shipped icon is the square ItFtI seal', async (t) => {
  const real = readFileSync(path.join(repositoryRoot, ICON_SOURCE), 'utf8');
  assert.ok(squareViewBox(real));
  assert.match(real, /viewBox="0 -2 1824 1824"/);
  assert.ok(!squareViewBox('<svg viewBox="0 0 1824 1820"></svg>'));
  assert.ok(!squareViewBox('<svg viewBox="0 0 32 32"></svg>'));
  const f = fixture(t);
  await run(f.build, f);
  assert.ok(squareViewBox(readFileSync(path.join(f.output, 'assets/logo.svg'), 'utf8')));
});

test('the approved wording constant matches what the build writes', () => {
  const manifest = pluginManifest('0.0.1');
  assert.equal(manifest.description, LISTING.longDescription);
  assert.equal(manifest.extensions['com.openai'].interface.displayName, LISTING.displayName);
  assert.ok(Object.isFrozen(LISTING));
});

test('provenance records the source, the server and every file hash', async (t) => {
  const f = fixture(t);
  await run(f.build, f);
  const provenance = readJson(path.join(f.output, 'provenance.json'));
  assert.equal(provenance.contractVersion, 'itf.openai-plugin/0.1');
  assert.equal(provenance.repository, 'zhiganov/impact-to-funding');
  assert.equal(provenance.sourceCommit, f.source.commit);
  assert.equal(provenance.tag, 'v9.9.9');
  assert.equal(provenance.skillVersion, '9.9.9');
  assert.equal(provenance.mcpServer, 'https://mcp.itfti.org/mcp');
  assert.deepEqual(Object.keys(provenance.files), listFiles(f.output).filter((file) => file !== 'provenance.json'));
  for (const [file, hash] of Object.entries(provenance.files)) {
    assert.equal(hash, createHash('sha256').update(readFileSync(path.join(f.output, file))).digest('hex'));
  }
});

test('refusals precede any preparation and keep the output untouched', async (t) => {
  for (const override of [{ nodeVersion: () => '20.19.0' },
    { treeState: () => ' M SKILL.md' },
    { releaseCommit: () => ({ tag: null, onMain: false }) }]) {
    const f = fixture(t, override);
    mkdirSync(path.join(f.output, 'sentinel'));
    await assert.rejects(run(f.build, f), /Node 22 or later is required to build the OpenAI plugin|dirty|reachable/);
    assert.equal(f.calls.prepare, 0);
    assert.ok(existsSync(path.join(f.output, 'sentinel')));
  }
  const short = fixture(t);
  await assert.rejects(run(short.build, short, { commit: 'main' }), /full lowercase 40-character source commit/);
  const occupied = fixture(t);
  writeFileSync(path.join(occupied.output, 'existing.txt'), 'sentinel\n');
  await assert.rejects(run(occupied.build, occupied), /not empty/);
  assert.equal(occupied.calls.prepare, 0);
});

test('deterministic verification matches two builds and reports drift', async (t) => {
  const f = fixture(t);
  const result = await run(f.build, f, { verifyDeterministic: true });
  assert.equal(result.deterministic, 'matched');
  assert.equal(f.calls.prepare, 2);
  let builds = 0;
  const drifting = fixture(t, {
    async prepare(clone, commit, options) {
      builds += 1;
      const observed = await defaultPrepare(clone, commit, options);
      if (builds > 1) writeFileSync(path.join(clone, 'assets', 'report.md'), `drift ${builds}\n`);
      return observed;
    },
  });
  await assert.rejects(run(drifting.build, drifting, { verifyDeterministic: true }),
    /Two plugin builds from the same commit differ: provenance\.json, skills\/impact-to-funding\/assets\/report\.md/);
});
