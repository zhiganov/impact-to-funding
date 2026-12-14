import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = fileURLToPath(new URL('../', import.meta.url));

function files(directory = root) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (['.git', '.DS_Store', 'node_modules', 'private', 'outputs', 'evidence'].includes(entry.name)
      || /^\.env(?:\.|$)/.test(entry.name)) return [];
    assert.ok(!entry.isSymbolicLink(), `Unexpected symlink: ${entry.name}`);
    const absolute = path.join(directory, entry.name);
    return entry.isDirectory() ? files(absolute) : [absolute];
  });
}

test('entry point has valid metadata in the supported simple format', () => {
  const skill = readFileSync(path.join(root, 'SKILL.md'), 'utf8');
  const match = skill.match(/^---\nname: ([a-z0-9-]+)\ndescription: ("[^\n]+")\nlicense: CC-BY-SA-4\.0\nmetadata:\n  version: ("[^\n]+")\n---\n/);
  assert.ok(match, 'Expected name, description, licence and standard metadata.version');
  const name = match[1];
  assert.ok(name.length <= 64 && !/(^\-|\-$|--)/.test(name));
  assert.equal(name, path.basename(root));
  const description = JSON.parse(match[2]);
  assert.ok(description.length > 0 && description.length <= 1024);
  const version = JSON.parse(match[3]);
  assert.match(version, /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/);
  assert.ok(skill.split('\n').length < 500);
});

test('reciprocal content and MIT software have separate explicit licence scopes', () => {
  const scope = readFileSync(path.join(root, 'LICENSE'), 'utf8');
  assert.match(scope, /Original written content: CC-BY-SA-4\.0/);
  assert.match(scope, /Original software: MIT/);
  assert.match(scope, /does not revoke MIT permissions/);
  assert.match(readFileSync(path.join(root, 'LICENSE-CODE'), 'utf8'), /^MIT License\n/);
  assert.match(readFileSync(path.join(root, 'LICENSE-CONTENT.md'), 'utf8'), /creativecommons\.org\/licenses\/by-sa\/4\.0\/legalcode\.en/);
  for (const packagePath of ['mcp/package.json', 'tools/support-profile/package.json', 'tools/skill-package/package.json', 'tools/readability/package.json', 'tools/impact-badge/package.json', 'tools/portable-records/package.json', 'tools/github-sponsorship/package.json', 'tools/library-runtime/package.json', 'tools/claude-plugin/package.json', 'tools/openai-plugin/package.json', 'tools/itfti-records/package.json']) {
    assert.equal(JSON.parse(readFileSync(path.join(root, packagePath), 'utf8')).license, 'MIT');
  }
  const manifest = JSON.parse(readFileSync(path.join(root, 'funding.json'), 'utf8'));
  assert.deepEqual(manifest.projects[0].licenses, ['spdx:CC-BY-SA-4.0', 'spdx:MIT']);
});

test('hosted profile guidance distinguishes publishing permission from draft approval', () => {
  const guide = readFileSync(path.join(root, 'docs/hosted-profile-mcp.md'), 'utf8');
  const reference = readFileSync(path.join(root, 'references/profile-draft-handoff.md'), 'utf8').replace(/\s+/g, ' ');
  const privacy = readFileSync(path.join(root, 'PRIVACY.md'), 'utf8').replace(/\s+/g, ' ');
  const toolNames = [...guide.matchAll(/^\| `(profile_[a-z_]+)` \|/gm)].map((match) => match[1]).sort();
  assert.deepEqual(toolNames, [
    'profile_get', 'profile_search', 'profile_prepare_update', 'profile_publish_update',
    'profile_publish', 'profile_unpublish', 'profile_revoke_publishing', 'profile_sign_out',
  ].sort());
  assert.match(reference, /Wait for the person's explicit approval of that exact draft/);
  assert.match(reference, /it is not approval of this draft/);
  assert.match(reference, /First publication uses `profile_publish`; removal uses `profile_unpublish` with the current CID/);
  assert.match(reference, /It relies on the client to show the diff/);
  assert.match(privacy, /With chat approval enabled, the client is responsible/);
  assert.match(guide, /Browser confirmation is the default; chat publishing needs an explicit opt-in/);
  assert.match(guide, /held in server memory and are lost on restart/);
  assert.doesNotMatch(guide, /The server has six tools/);
});

test('optional notice routing reads the reference, runs the check and preserves the moved rules', () => {
  const skill = readFileSync(path.join(root, 'SKILL.md'), 'utf8');
  const section = skill.split('## Optional update notice\n\n')[1]?.split('\n## ')[0];
  assert.ok(section, 'The core retains the optional notice route');
  assert.ok(section.length < 450, 'Host-specific detail stays outside the core');
  assert.match(section, /actual base directory and permits local execution, read \[update-notice instructions\]\(references\/update-notice\.md\) and run the check it describes, once per activation/);
  assert.match(section, /Skip an unavailable or denied check silently unless the person asks about updates/);
  assert.match(section, /Never block the conversation, enable notices without consent, retry a denied check, or update during this turn/);
  assert.doesNotMatch(section, /NOTICE_OFFER|UPDATE_AVAILABLE|RELEASE_AVAILABLE|CLAUDE_SKILL_DIR/);
  const reference = readFileSync(path.join(root, 'references/update-notice.md'), 'utf8');
  const moved = reference.split('# Optional update-notice instructions\n\n')[1]
    .replace('(https://github.com/zhiganov/impact-to-funding/blob/main/docs/update-notices.md)', '(docs/update-notices.md)').trim();
  // The two paragraphs from the pre-refactor core at 2776604 are unchanged,
  // apart from the human-guide link, which now points at the GitHub URL and is
  // normalised here back to the form pinned above.
  assert.equal(createHash('sha256').update(moved).digest('hex'),
    'e97ce8801d947a3ac97660c21026ac37e6f2ac65b17b98c0b06f39f0d22d25ab');
});

test('optional check-back routing reads its reference and keeps consent in the core', () => {
  const skill = readFileSync(path.join(root, 'SKILL.md'), 'utf8');
  const section = skill.split('## Optional three-month check-back\n\n')[1]?.split('\n## ')[0];
  assert.ok(section, 'The core routes to the optional check-back');
  assert.ok(section.length < 450, 'Host-specific detail stays outside the core');
  assert.match(section, /read \[check-back instructions\]\(references\/check-back\.md\) and run the check it describes, once per activation/);
  assert.match(section, /only after finishing a task, at most once per conversation, and never save anything without consent/);
  assert.doesNotMatch(section, /CHECK_BACK_/);
  const reference = readFileSync(path.join(root, 'references/check-back.md'), 'utf8');
  assert.match(reference, /It never contacts a network service/);
  assert.match(reference, /Never submit anything yourself/);
  assert.match(reference, /tools\/skill-package\/check-back-entry\.mjs/);
  assert.ok(statSync(path.join(root, 'tools/skill-package/check-back-entry.mjs')).isFile());
});

test('all Markdown local links resolve inside the distributable package', () => {
  for (const file of files().filter((item) => item.endsWith('.md'))) {
    const text = readFileSync(file, 'utf8');
    for (const match of text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
      const target = match[1];
      if (/^https?:\/\//.test(target) || target.startsWith('#')) continue;
      assert.ok(!path.isAbsolute(target), `Absolute link in ${file}: ${target}`);
      const resolved = path.resolve(path.dirname(file), target.split('#')[0]);
      assert.ok(resolved.startsWith(root), `Outside-package link: ${target}`);
      assert.ok(statSync(resolved).isFile(), `Missing file: ${target}`);
    }
  }
});

test('runtime files link to nothing in docs/', () => {
  const runtime = [path.join(root, 'SKILL.md')];
  for (const directory of ['playbooks', 'references', 'assets']) {
    runtime.push(...files(path.join(root, directory)));
  }
  const docsRoot = path.join(root, 'docs');
  for (const file of runtime) {
    const text = readFileSync(file, 'utf8');
    for (const match of text.matchAll(/\]\(([^)]+)\)/g)) {
      const target = match[1];
      if (/^https?:\/\//.test(target) || target.startsWith('#')) continue;
      const resolved = path.resolve(path.dirname(file), target.split('#')[0]);
      assert.ok(resolved !== docsRoot && !resolved.startsWith(docsRoot + path.sep),
        `Runtime file links into docs/: ${path.relative(root, file)}: ${target}`);
    }
  }
});

test('text files have final newlines and no trailing whitespace or local-machine paths', () => {
  for (const file of files()) {
    const text = readFileSync(file, 'utf8');
    assert.ok(text.endsWith('\n'), `Missing final newline: ${file}`);
    assert.ok(!/[^\S\n]+$/m.test(text), `Trailing whitespace: ${file}`);
    assert.ok(!/(?:\/Users\/|\/home\/|file:\/\/|[A-Z]:\\Users\\)/.test(text),
      `Local-machine reference: ${file}`);
  }
});

test('ask-for-support routing is optional and the shared funding reference leaves theory optional', () => {
  const skill = readFileSync(path.join(root, 'SKILL.md'), 'utf8');
  const funding = readFileSync(path.join(root, 'references/funding-and-review.md'), 'utf8');
  const playbook = readFileSync(path.join(root, 'playbooks/ask-for-support.md'), 'utf8');
  assert.match(skill, /When preparing or revising a request for support or funding/);
  assert.match(skill, /the older `support-brief`/);
  assert.match(skill, /\[ask-for-support playbook\]\(playbooks\/ask-for-support\.md\)/);
  assert.match(skill, /If the skill is invoked without a task[^\n]*ask one open question/);
  assert.match(funding, /a named or completed theory is optional/i);
  assert.match(playbook, /A named or completed\s+theory of change is optional/i);
});

test('a role with no fixed outputs is a legitimate support request', () => {
  const funding = readFileSync(path.join(root, 'references/funding-and-review.md'), 'utf8');
  const playbook = readFileSync(path.join(root, 'playbooks/ask-for-support.md'), 'utf8');
  const report = readFileSync(path.join(root, 'assets/report.md'), 'utf8');
  const example = readFileSync(path.join(root, 'examples/role-request.md'), 'utf8');
  assert.match(funding, /### A role, not a deliverable/);
  assert.match(funding, /Don't\s+invent deliverables or milestones/);
  assert.match(funding, /Don't assume a funder accepts them/);
  assert.match(funding, /review points and signs it isn't working/i);
  assert.match(playbook, /\*\*Terms of support:\*\*/);
  assert.match(playbook, /funding-and-review\.md#a-role-not-a-deliverable/);
  assert.match(report, /start from what was tried/);
  assert.match(example, /Entirely fictional/);
  assert.match(example, /not model responses or behavioural test results/);
});

test('GitHub sponsorship source routing is optional and preserves drafting boundaries', () => {
  const skill = readFileSync(path.join(root, 'SKILL.md'), 'utf8');
  const playbook = readFileSync(path.join(root, 'playbooks/github-sponsorship.md'), 'utf8');
  const examples = readFileSync(path.join(root, 'examples/github-sponsorship.md'), 'utf8');
  assert.match(skill, /Only when the person asks for GitHub Sponsors material or a repository's `FUNDING\.yml`/);
  assert.match(skill, /\[GitHub sponsorship playbook\]\(playbooks\/github-sponsorship\.md\)/);
  assert.match(playbook, /\[ask-for-support playbook\]\(ask-for-support\.md\)/);
  assert.match(playbook, /Preserve existing entries/);
  assert.match(playbook, /inherited links as unknown/);
  assert.match(playbook, /A funding link does not activate an inactive plan/);
  assert.match(playbook, /Private sponsorship data stays private/);
  assert.match(playbook, /authoring guidance, not a YAML adapter or payment service/);
  assert.match(playbook, /\[account overview\]\(\.\.\/tools\/github-sponsorship\/README\.md#sponsors-account-overview\)/);
  assert.match(readFileSync(path.join(root, 'tools/github-sponsorship/README.md'), 'utf8'), /leaves the account unchanged/);
  assert.match(playbook, /\[offline transaction review\]\(\.\.\/tools\/github-sponsorship\/README\.md#offline-export-reporting\)/);
  assert.match(readFileSync(path.join(root, 'tools/github-sponsorship/README.md'), 'utf8'), /supplied context/);
  assert.match(examples, /Entirely fictional/);
  assert.match(examples, /not model\s+responses/);
});

test('task focus keeps supporting context separate from a selected relationship task', () => {
  const skill = readFileSync(path.join(root, 'SKILL.md'), 'utf8');
  const examples = readFileSync(path.join(root, 'examples/task-focus.md'), 'utf8');
  const checks = readFileSync(path.join(root, 'docs/checks/task-focus-checks.md'), 'utf8');
  assert.match(skill, /Keep the person's requested work central when they add supporting context/);
  assert.match(skill, /then continue it before asking another supporting-detail question/);
  assert.match(skill, /Follow a relationship or scheduling thread when the person asks/);
  assert.match(skill, /a specific missing fact blocks the next useful part/);
  assert.match(skill, /continue any part that can proceed/);
  assert.match(examples, /Entirely fictional/);
  assert.match(examples, /authored examples, not model responses or behavioural test results/);
  assert.match(examples, /The centre\s+hasn't agreed to participate/);
  assert.match(examples, /Pause the theory/);
  assert.match(examples, /Keep it unsent/);
  assert.match(examples, /approved the specific words for\s+public quotation/);
  assert.match(checks, /These are source checks/);
  assert.match(checks, /not fresh model\s+observations/);
});

test('theory reconstruction has an optional task route and reuses shared guidance', () => {
  const skill = readFileSync(path.join(root, 'SKILL.md'), 'utf8');
  const playbook = readFileSync(path.join(root, 'playbooks/reconstruct-theory-of-change.md'), 'utf8');
  assert.match(skill, /When asked to reconstruct a theory of change from existing work/);
  assert.match(skill, /\[reconstruction playbook\]\(playbooks\/reconstruct-theory-of-change\.md\)/);
  assert.match(skill, /ordinary theory development stays with the learning reference/);
  assert.match(playbook, /\[learning\]\(\.\.\/references\/learning\.md\)/);
  assert.match(playbook, /\[claim\]\(\.\.\/references\/claims\.md\)/);
  assert.match(playbook, /A short conversational account can be enough/);
  assert.match(playbook, /ways to continue, not stages everyone must complete/);
  assert.match(playbook, /Keep one list of claims, not a second one/);
  assert.match(playbook, /\[common formats\]\(\.\.\/references\/learning\.md#other-ways-to-build-one\)/);
  assert.match(playbook, /don't fill its empty boxes with guesses/);
  assert.match(playbook, /Both claim contribution, not attribution/);
});

test('reconstruction source separates views, causal support, roles and permissions', () => {
  const playbook = readFileSync(path.join(root, 'playbooks/reconstruct-theory-of-change.md'), 'utf8');
  for (const view of ['Stated theory', 'Inferred working theory', 'Attributed experience', 'Supported observations and gaps']) {
    assert.ok(playbook.includes(view), view);
  }
  assert.match(playbook, /Keep individual contributions separate from shared results/);
  assert.match(playbook, /Ask what might have happened without this work\. If nobody measured that, leave\s+it unknown/);
  assert.match(playbook, /stop at unsupported connections/);
  assert.match(playbook, /exact source versions and\s+corrections/);
  assert.match(playbook, /outside\s+the skill folder/);
  assert.match(playbook, /Collecting more, contacting people or publishing each need their own\s+permission/);
});

test('fictional reconstruction preserves the source correction and missing outcomes', () => {
  const example = readFileSync(path.join(root, 'examples/theory-reconstruction.md'), 'utf8');
  assert.match(example, /Entirely fictional/);
  assert.match(example, /not model responses or a behavioural test result/);
  for (const source of ['A1:', 'A2:', 'A3:', 'A4:', 'A5:', 'A6:']) assert.ok(example.includes(source), source);
  assert.match(example, /Version 1 counted five submissions; v2 corrects one to a saved draft/);
  assert.match(example, /Twelve attendance events are not twelve people/);
  assert.match(example, /Mentor compensation stays unknown/);
  assert.match(example, /Possible further benefit — analyst hypothesis/);
  assert.match(example, /More workshop counts would not resolve it/);
  assert.match(example, /private real-world working records belong outside/i);
});

test('package includes workflow, templates, provenance and clearly labelled synthetic examples', () => {
  for (const relative of [
    'README.md', 'LICENSE', 'SOURCES.md', 'references/claims.md', 'references/contributions.md',
    'references/update-notice.md',
    'references/funding-and-review.md', 'references/frameworks.md',
    'assets/assessment.md', 'assets/report.md', 'playbooks/ask-for-support.md',
    'playbooks/github-sponsorship.md', 'examples/github-sponsorship.md',
    'playbooks/reconstruct-theory-of-change.md', 'examples/theory-reconstruction.md',
    'examples/builder-case.md', 'examples/builder-assessment.md',
    'examples/portfolio-case.md', 'examples/portfolio-assessment.md',
    'examples/framework-lenses.md',
    'examples/claim-objections.md',
    'docs/design-scope-2026-11-04.md',
  ]) assert.ok(statSync(path.join(root, relative)).isFile(), relative);
  assert.match(readFileSync(path.join(root, 'examples/builder-case.md'), 'utf8'), /Entirely fictional/);
  assert.match(readFileSync(path.join(root, 'examples/builder-assessment.md'), 'utf8'), /not a behavioural test result/);
  assert.match(readFileSync(path.join(root, 'examples/portfolio-case.md'), 'utf8'), /Entirely fictional/);
  assert.match(readFileSync(path.join(root, 'examples/portfolio-assessment.md'), 'utf8'), /not a behavioural test result/);
  assert.match(readFileSync(path.join(root, 'examples/framework-lenses.md'), 'utf8'), /Entirely fictional/);
  assert.match(readFileSync(path.join(root, 'examples/framework-lenses.md'), 'utf8'), /not a behavioural test result/);
  const objections = readFileSync(path.join(root, 'examples/claim-objections.md'), 'utf8');
  assert.match(objections, /Entirely fictional/);
  assert.match(objections, /not model responses or a behavioural test result/);
  assert.match(readFileSync(path.join(root, 'references/claims.md'), 'utf8'),
    /## Before a claim goes public: look for what counts against it[\s\S]*Finding none doesn't prove it either/);
});

test('maintainer guidance stays outside the ItF skill', () => {
  const skill = readFileSync(path.join(root, 'SKILL.md'), 'utf8');
  assert.ok(!skill.includes('maintainers/'), 'SKILL.md must not route to maintainer guidance');
  const maintainer = readFileSync(path.join(root, 'maintainers/release-notes.md'), 'utf8');
  assert.match(maintainer, /It doesn't tag, publish or announce anything/);
  for (const file of files(path.join(root, 'playbooks')).concat(files(path.join(root, 'references')))) {
    assert.ok(!readFileSync(file, 'utf8').includes('maintainers/'), `Skill content routes to maintainer guidance: ${file}`);
  }
});

test('the package holds exactly one SKILL.md', () => {
  // Agents such as OpenCode load every SKILL.md inside an installed package.
  const found = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === '.git' || entry.name === 'node_modules' || entry.name === 'outputs') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === 'SKILL.md') found.push(path.relative(root, full));
    }
  };
  walk(root);
  assert.deepEqual(found, ['SKILL.md']);
});

test('the itf-profile plugin only connects to the hosted profile MCP, and itf stays offline', () => {
  const marketplace = JSON.parse(readFileSync(path.join(root, '.claude-plugin/marketplace.json'), 'utf8'));
  const itf = marketplace.plugins.find((plugin) => plugin.name === 'itf');
  const profile = marketplace.plugins.find((plugin) => plugin.name === 'itf-profile');
  if (itf.source.source === 'archive') {
    // Keep the existing listing valid until the separate marketplace PR switches it.
    assert.equal(itf.version, '0.10.0');
    assert.deepEqual(itf.source, {
      source: 'archive',
      url: 'https://github.com/zhiganov/impact-to-funding/releases/download/v0.10.0/itf-claude-plugin-v0.10.0.zip',
      sha256: '815827dc0d0fad13e337f685c8f8ef9b8466aed7b309f3d08d313ac5eff0d89d',
    });
  } else {
    assert.equal(itf.source.source, 'git-subdir');
    assert.equal(itf.source.url, 'https://github.com/ItFtI-org/itfti-plugins.git');
    assert.equal(itf.source.path, 'plugins/itf');
    assert.match(itf.source.sha ?? '', /^[a-f0-9]{40}$/i);
  }
  assert.equal(profile.source, './plugins/itf-profile');

  const manifest = JSON.parse(readFileSync(path.join(root, 'plugins/itf-profile/.claude-plugin/plugin.json'), 'utf8'));
  assert.equal(manifest.name, 'itf-profile');
  assert.equal(manifest.version, profile.version, 'Bump the marketplace entry with plugin.json');
  assert.deepEqual(manifest.mcpServers, { itfti: { type: 'http', url: 'https://mcp.itfti.org/mcp' } });
  assert.equal(manifest.skills, undefined, 'itf-profile carries no skill');
  assert.deepEqual(readdirSync(path.join(root, 'plugins/itf-profile')).sort(), ['.claude-plugin', 'README.md']);
});

test('playbook marketplace entries pin plugins and name existing playbooks', () => {
  const marketplace = JSON.parse(readFileSync(path.join(root, '.claude-plugin/marketplace.json'), 'utf8'));
  const entries = marketplace.plugins.filter(({ name }) => name !== 'itf' && name !== 'itf-profile');
  assert.ok(entries.length > 0, 'Expected at least one playbook marketplace entry');

  for (const { name, source, version } of entries) {
    const match = /^itf-([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(name);
    assert.ok(match, `${name}: expected an entry named itf-<task>`);
    const playbook = `playbooks/${match[1]}.md`;
    assert.ok(statSync(path.join(root, playbook), { throwIfNoEntry: false })?.isFile(), `${name}: missing ${playbook}`);
    assert.equal(source?.source, 'git-subdir', `${name}: expected a git-subdir source`);
    assert.equal(source.url, 'https://github.com/ItFtI-org/itfti-plugins.git', `${name}: wrong plugin repository`);
    assert.equal(source.path, `plugins/${name}`, `${name}: wrong plugin path`);
    assert.match(source.sha ?? '', /^[a-f0-9]{40}$/i, `${name}: expected a full commit SHA`);
    assert.ok(typeof version === 'string' && version.trim(), `${name}: expected a version`);
  }
});
