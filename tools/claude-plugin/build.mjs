import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createBuild as createRuntimeBuild } from '../library-runtime/build.mjs';
import {
  copySkill, createBuildRunner, defaultPrepare, defaultReleaseCommit, defaultTreeState, hashFiles,
  listFiles, parseBuildArguments, REPOSITORY, skillDescription,
} from '../plugin-build/shared.mjs';

export { defaultPrepare, linkClosure, pinOutwardLinks } from '../plugin-build/shared.mjs';

// LICENSE is a scope note; LICENSE-CODE carries the MIT text it points to, which
// the shipped server code needs.
const ROOT_DOCUMENTS = ['SKILL.md', 'LICENSE', 'LICENSE-CODE', 'PRIVACY.md', 'SOURCES.md'];

export function defaultSourceRoot() {
  // tools/claude-plugin/build.mjs -> the repository root two levels up.
  return fileURLToPath(new URL('../..', import.meta.url));
}

function defaultRuntimeBuild({ commit, output, source }) {
  return createRuntimeBuild()({ commit, output, source });
}

async function buildFolder({ commit, tag, target, prepare, runtimeBuild, source }) {
  mkdirSync(target, { recursive: true, mode: 0o700 });
  const clone = mkdtempSync(path.join(tmpdir(), 'itf-claude-plugin-'));
  try {
    const observed = await prepare(clone, commit, { source });
    const skill = readFileSync(path.join(clone, 'SKILL.md'), 'utf8');
    copySkill({ clone, target, commit, rootDocuments: ROOT_DOCUMENTS });

    const runtime = await runtimeBuild({ commit, output: path.join(target, 'library-runtime'), source });
    const runtimeProvenance = JSON.parse(readFileSync(path.join(target, 'library-runtime', 'provenance.json'), 'utf8'));
    mkdirSync(path.join(target, '.claude-plugin'), { mode: 0o700 });
    const manifest = {
      name: 'itf',
      version: observed.skillVersion,
      description: skillDescription(skill),
      author: { name: 'Artem Zhiganov' },
      skills: '.',
      mcpServers: {
        itf_library: {
          command: 'node',
          args: ['${CLAUDE_PLUGIN_ROOT}/library-runtime/server/server.mjs',
            '--snapshot', '${CLAUDE_PLUGIN_ROOT}/library-runtime/library-snapshot.json'],
        },
      },
    };
    writeFileSync(path.join(target, '.claude-plugin', 'plugin.json'), `${JSON.stringify(manifest, null, 2)}\n`, { flag: 'wx', mode: 0o600 });

    const files = hashFiles(target, listFiles(target));
    const provenance = {
      contractVersion: 'itf.claude-plugin/0.1',
      repository: REPOSITORY,
      sourceCommit: commit,
      tag,
      skillVersion: observed.skillVersion,
      runtimeProvenance,
      runtimeCheck: runtime.runtimeCheck,
      // Every file in this folder except provenance.json itself.
      files,
    };
    writeFileSync(path.join(target, 'provenance.json'), `${JSON.stringify(provenance, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
    return { provenance, runtimeCheck: runtime.runtimeCheck };
  } finally {
    rmSync(clone, { recursive: true, force: true });
  }
}

export function createPluginBuild({
  sourceRoot = defaultSourceRoot(),
  prepare = defaultPrepare,
  runtimeBuild = defaultRuntimeBuild,
  nodeVersion,
  treeState = defaultTreeState,
  releaseCommit = defaultReleaseCommit,
} = {}) {
  const run = createBuildRunner({
    label: 'Claude Code plugin', outputName: 'claude-plugin', sourceRoot, nodeVersion, treeState, releaseCommit,
    buildFolder: ({ commit, tag, target, source }) => buildFolder({ commit, tag, target, prepare, runtimeBuild, source }),
  });
  return async function build(options = {}) {
    const { first, release, resolved } = await run(options);
    return { status: 'built', sourceCommit: options.commit, tag: release.tag,
      skillVersion: first.provenance.skillVersion,
      runtimeCheck: first.runtimeCheck,
      fileCount: Object.keys(first.provenance.files).length + 1,
      deterministic: options.verifyDeterministic ? 'matched' : 'not-checked', output: resolved };
  };
}

async function main() {
  const options = parseBuildArguments(process.argv.slice(2),
    'Usage: node tools/claude-plugin/build.mjs --commit FULL_SHA [--output EMPTY_DIR] [--source LOCAL_CHECKOUT] [--verify-deterministic]');
  const build = createPluginBuild();
  const result = await build(options);
  console.log(JSON.stringify({ ...result, runtimeCheck: { status: result.runtimeCheck.status,
    sourceCommit: result.runtimeCheck.sourceCommit, snapshotId: result.runtimeCheck.snapshotId } }, null, 2));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error?.message || 'Claude Code plugin build failed. No output was kept.');
    process.exitCode = 1;
  });
}
