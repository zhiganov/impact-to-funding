// Shared steps for the plugin builds (tools/claude-plugin and
// tools/openai-plugin): source checks, file selection, link handling,
// provenance hashes, staging and the deterministic rebuild check.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { prepareRuntimeSource } from '../skill-package/lib/runtime-source.mjs';
import { sourceGit } from '../skill-package/lib/git.mjs';

export const REPOSITORY = 'zhiganov/impact-to-funding';
export const SKILL_DIRECTORIES = ['playbooks', 'references', 'assets'];

export function defaultTreeState(root) {
  return sourceGit(['-C', root, 'status', '--porcelain']);
}

export function defaultReleaseCommit(root, commit) {
  let onMain = true;
  try {
    sourceGit(['-C', root, 'merge-base', '--is-ancestor', commit, 'refs/remotes/origin/main']);
  } catch {
    onMain = false;
  }
  const tags = sourceGit(['-C', root, 'tag', '--points-at', commit]).trim();
  return { tag: tags ? tags.split('\n')[0].trim() : null, onMain };
}

// A no-op install: the plugin builds copy committed files, so the clone they
// read never needs node_modules.
function installNothing() {}

export function defaultPrepare(clone, commit, { source }) {
  return prepareRuntimeSource(clone, commit, { localSource: source, includeDev: false, install: installNothing });
}

export function copyTree(from, to) {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    const source = path.join(from, entry.name);
    const target = path.join(to, entry.name);
    if (entry.isDirectory()) copyTree(source, target);
    else if (entry.isFile()) copyFileSync(source, target);
    else throw new Error(`Unsupported file type in the plugin source: ${entry.name}`);
  }
}

export function listFiles(root, prefix = '') {
  const files = [];
  for (const entry of readdirSync(path.join(root, prefix), { withFileTypes: true })) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...listFiles(root, relative));
    else if (entry.isFile()) files.push(relative);
    else throw new Error(`Unsupported file type in the plugin output: ${relative}`);
  }
  return files.sort();
}

export function hashFiles(root, files) {
  const hashes = {};
  for (const file of files) {
    hashes[file] = createHash('sha256').update(readFileSync(path.join(root, file))).digest('hex');
  }
  return hashes;
}

export function skillDescription(text) {
  const description = text.match(/^description: ("(?:[^"\\]|\\.)+")$/m)?.[1];
  if (!description) throw new Error('The source SKILL.md has no readable description');
  return JSON.parse(description);
}

function isExternal(target) {
  return /^https?:\/\//.test(target) || target.startsWith('#') || /^[a-z]+:/.test(target);
}

// Every relative Markdown link in the skill's runtime files (SKILL.md,
// playbooks/, references/, assets/) must resolve inside the package. Returns
// the set of linked files that live outside the copied skill directories.
export function linkClosure(root, files) {
  const linked = new Map();
  for (const file of files) {
    const text = readFileSync(path.join(root, file), 'utf8');
    for (const match of text.matchAll(/\]\(([^)]+)\)/g)) {
      const target = match[1];
      if (isExternal(target)) continue;
      const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), target.split('#')[0]));
      if (!resolved || resolved.startsWith('..')) {
        throw new Error(`A runtime link escapes the package: ${file}: ${target}`);
      }
      if (linked.has(resolved) || files.includes(resolved) || existsSync(path.join(root, resolved))) continue;
      linked.set(resolved, null);
    }
  }
  return [...linked.keys()].sort();
}

// Files copied in for reference (examples, tool guides, root notes) can link to
// repository files the plugin leaves out, mostly under docs/. Point those links
// at the same file on GitHub, pinned to the source commit, so they still work
// from an installed plugin. Links that resolve inside the package are kept.
export function pinOutwardLinks(root, files, commit) {
  for (const file of files) {
    if (!file.endsWith('.md')) continue;
    const full = path.join(root, file);
    const text = readFileSync(full, 'utf8');
    const rewritten = text.replace(/\]\(([^)\s]+)\)/g, (match, target) => {
      if (isExternal(target)) return match;
      const [pathPart, anchor] = target.split('#');
      const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), pathPart)).replace(/\/$/, '');
      if (!resolved || resolved.startsWith('..') || existsSync(path.join(root, resolved))) return match;
      return `](https://github.com/${REPOSITORY}/blob/${commit}/${resolved}${anchor ? `#${anchor}` : ''})`;
    });
    if (rewritten !== text) writeFileSync(full, rewritten);
  }
}

// Relative links in the given Markdown files that do not name an existing file
// or folder inside `root`. An empty list means every link resolves.
export function unresolvedLinks(root, files) {
  const broken = [];
  for (const file of files) {
    if (!file.endsWith('.md')) continue;
    const text = readFileSync(path.join(root, file), 'utf8');
    for (const match of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = match[1];
      if (isExternal(target)) continue;
      const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), target.split('#')[0]));
      if (!resolved || resolved.startsWith('..') || !existsSync(path.join(root, resolved))) broken.push(`${file}: ${target}`);
    }
  }
  return broken;
}

// Copy the skill into `target` from a prepared clone: SKILL.md, the root
// documents, playbooks/, references/, assets/, and every file their relative
// links name. docs/ never ships, so a source that still links into it is
// refused rather than silently widened. Returns the linked files copied in.
export function copySkill({ clone, target, commit, rootDocuments }) {
  for (const directory of SKILL_DIRECTORIES) copyTree(path.join(clone, directory), path.join(target, directory));
  for (const document of rootDocuments) copyFileSync(path.join(clone, document), path.join(target, document));
  const runtimeFiles = ['SKILL.md', ...SKILL_DIRECTORIES.flatMap((directory) => listFiles(target, directory))];
  const linkedFiles = linkClosure(target, runtimeFiles);
  for (const linked of linkedFiles) {
    if (linked === 'docs' || linked.startsWith('docs/')) {
      throw new Error(`The source commit's skill still links into docs/: ${linked}. Build from a commit after the docs/ decoupling.`);
    }
    const from = path.join(clone, linked);
    if (!existsSync(from) || !statSync(from).isFile()) throw new Error(`A runtime link names a missing file: ${linked}`);
    mkdirSync(path.dirname(path.join(target, linked)), { recursive: true });
    copyFileSync(from, path.join(target, linked));
  }
  pinOutwardLinks(target, [...linkedFiles, ...rootDocuments.filter((document) => document !== 'SKILL.md')], commit);
  return linkedFiles;
}

// The checks, staging and atomic hand-over every plugin build shares. Nothing
// reaches `output` until the whole build (twice, with verifyDeterministic) has
// passed. `buildFolder({ commit, tag, target, source })` fills one folder and
// returns `{ provenance, ...extra }`.
export function createBuildRunner({
  label, outputName, sourceRoot, buildFolder,
  nodeVersion = () => process.versions.node,
  treeState = defaultTreeState,
  releaseCommit = defaultReleaseCommit,
}) {
  return async function build({ commit, output, source = null, verifyDeterministic = false } = {}) {
    if (!/^[0-9a-f]{40}$/.test(commit ?? '')) {
      throw new TypeError('A full lowercase 40-character source commit is required');
    }
    const major = Number(/^v?(\d+)/.exec(nodeVersion())?.[1]);
    if (!(major >= 22)) throw new Error(`Node 22 or later is required to build the ${label}`);
    if (treeState(sourceRoot).trim() !== '') {
      throw new Error('The source checkout is dirty; commit or clean it before building a plugin release');
    }
    const release = releaseCommit(sourceRoot, commit);
    if (!release.onMain && !release.tag) {
      throw new Error('The selected commit is not reachable from main and has no release tag');
    }
    const resolved = path.resolve(output ?? path.join(sourceRoot, 'outputs', outputName));
    if (existsSync(resolved)) {
      if (!statSync(resolved).isDirectory() || readdirSync(resolved).length > 0) {
        throw new Error('The output directory is not empty');
      }
    } else mkdirSync(path.dirname(resolved), { recursive: true, mode: 0o700 });
    const staging = mkdtempSync(path.join(path.dirname(resolved), `${outputName}-build-`));
    let complete = false;
    try {
      mkdirSync(staging, { recursive: true, mode: 0o700 });
      const first = await buildFolder({ commit, tag: release.tag, target: staging, source });
      if (verifyDeterministic) {
        const second = mkdtempSync(path.join(path.dirname(resolved), `${outputName}-build-`));
        try {
          await buildFolder({ commit, tag: release.tag, target: second, source });
          const left = hashFiles(staging, listFiles(staging));
          const right = hashFiles(second, listFiles(second));
          const differences = [];
          for (const file of new Set([...Object.keys(left), ...Object.keys(right)])) {
            if (left[file] !== right[file]) differences.push(file);
          }
          if (differences.length > 0) {
            throw new Error(`Two plugin builds from the same commit differ: ${differences.join(', ')}`);
          }
        } finally {
          rmSync(second, { recursive: true, force: true });
        }
      }
      if (existsSync(resolved)) rmSync(resolved, { recursive: true });
      renameSync(staging, resolved);
      complete = true;
      return { first, release, resolved };
    } finally {
      if (!complete) rmSync(staging, { recursive: true, force: true });
    }
  };
}

// Parse `--commit SHA [--output DIR] [--source DIR] [--verify-deterministic]`.
export function parseBuildArguments(arguments_, usage) {
  const options = {};
  for (let i = 0; i < arguments_.length; i += 1) {
    const argument = arguments_[i];
    if (argument === '--verify-deterministic') {
      if ('verifyDeterministic' in options) throw new TypeError('Repeated option: --verify-deterministic');
      options.verifyDeterministic = true;
      continue;
    }
    const value = arguments_[i + 1];
    if (!value) throw new TypeError(`Missing value for ${argument}`);
    if (!['--commit', '--output', '--source'].includes(argument)) throw new TypeError(`Unknown option: ${argument}`);
    const key = argument.slice(2);
    if (key in options) throw new TypeError(`Repeated option: ${argument}`);
    options[key] = value;
    i += 1;
  }
  if (!options.commit) throw new TypeError(usage);
  return options;
}
