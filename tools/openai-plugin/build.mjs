// Build the ItF plugin for ChatGPT and Codex in the portable Agent Plugins
// layout: the skill under skills/impact-to-funding/, the hosted mcp.itfti.org server as the
// one MCP server, and the ItFtI seal as the icon. No local runtime, no hooks,
// no apps.
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  copySkill, createBuildRunner, defaultPrepare, defaultReleaseCommit, defaultTreeState, hashFiles,
  listFiles, parseBuildArguments, REPOSITORY, unresolvedLinks,
} from '../plugin-build/shared.mjs';

// The folder matches the skill's frontmatter name, as the Agent Skills spec expects.
export const SKILL_ROOT = 'skills/impact-to-funding';
export const ICON_SOURCE = 'tools/openai-plugin/assets/itf-seal.svg';
export const ICON_PATH = './assets/logo.svg';
export const MCP_ORIGIN = 'https://mcp.itfti.org';

// The listing wording the owner approved on 2026-12-14. Change it only with
// the owner's approval.
export const LISTING = Object.freeze({
  displayName: 'Impact to Funding',
  shortDescription: 'A credible case for support',
  longDescription: "Impact to Funding (ItF) helps you make claims that hold up, learn from others' work, and ask funders that fit. It keeps what you did apart from what it caused, checks claims against your evidence, and builds a support request from funders' own pages. With the connected ItFtI server, you can read impact profiles and prepare changes to your own.",
  defaultPrompt: Object.freeze([
    'Help me write an impact profile for my project.',
    'Turn what my project has done into a theory of change.',
    'Which funders might fit my project, and are they open now?',
  ]),
  developerName: 'Citizen Infrastructure',
  category: 'Productivity',
  websiteURL: 'https://itfti.org',
  supportURL: 'https://github.com/zhiganov/impact-to-funding/issues',
  privacyPolicyURL: 'https://github.com/zhiganov/impact-to-funding/blob/main/PRIVACY.md',
});

// LICENSE is a scope note; LICENSE-CODE carries the MIT text it points to.
// PRIVACY.md and SOURCES.md are linked from the skill itself.
const ROOT_DOCUMENTS = ['SKILL.md', 'LICENSE', 'LICENSE-CODE', 'PRIVACY.md', 'SOURCES.md'];

export function defaultSourceRoot() {
  // tools/openai-plugin/build.mjs -> the repository root two levels up.
  return fileURLToPath(new URL('../..', import.meta.url));
}

export function pluginManifest(version) {
  return {
    $schema: 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json',
    name: 'itf',
    version,
    description: LISTING.longDescription,
    author: { name: LISTING.developerName },
    homepage: LISTING.websiteURL,
    repository: `https://github.com/${REPOSITORY}`,
    license: 'CC-BY-SA-4.0 AND MIT',
    keywords: ['impact', 'funding', 'theory of change', 'grants', 'evidence', 'open source', 'public goods', 'nonprofit'],
    extensions: {
      'com.openai': {
        interface: {
          displayName: LISTING.displayName,
          shortDescription: LISTING.shortDescription,
          longDescription: LISTING.longDescription,
          developerName: LISTING.developerName,
          category: LISTING.category,
          defaultPrompt: [...LISTING.defaultPrompt],
          logo: ICON_PATH,
          composerIcon: ICON_PATH,
          websiteURL: LISTING.websiteURL,
          supportURL: LISTING.supportURL,
          privacyPolicyURL: LISTING.privacyPolicyURL,
        },
      },
    },
  };
}

export function mcpManifest() {
  return {
    $schema: 'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json',
    mcpServers: {
      itfti: {
        type: 'streamable-http',
        url: `${MCP_ORIGIN}/mcp`,
        extensions: {
          'com.openai': {
            auth: {
              type: 'oauth',
              authorizationUrl: `${MCP_ORIGIN}/mcp/authorize`,
              tokenUrl: `${MCP_ORIGIN}/mcp/token`,
              registrationUrl: `${MCP_ORIGIN}/mcp/register`,
              client: { mode: 'dcr' },
            },
          },
        },
      },
    },
  };
}

function httpsUrl(value) {
  try {
    return new URL(value).protocol === 'https:' && value.length <= 1024;
  } catch {
    return false;
  }
}

// The square-icon rule: a square viewBox of at least 48 units.
export function squareViewBox(svg) {
  const box = /<svg\b[^>]*\bviewBox="([^"]+)"/.exec(svg)?.[1]?.trim().split(/[\s,]+/).map(Number);
  return Boolean(box && box.length === 4 && box.every(Number.isFinite) && box[2] === box[3] && box[2] >= 48);
}

// Check the manifests against the limits in OpenAI's plugin guide (read
// 2026-12-14). Returns a list of problems; an empty list means it passes.
export function manifestProblems(manifest, mcp, root = null) {
  const problems = [];
  const check = (ok, message) => { if (!ok) problems.push(message); };
  const text = (value, max) => typeof value === 'string' && value.length > 0 && value.length <= max;
  check(manifest.$schema === 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json', 'plugin.json $schema');
  check(manifest.name === 'itf', 'plugin.json name');
  check(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(manifest.version ?? ''), 'plugin.json version is not semver');
  check(text(manifest.description, 4000), 'description is missing or over 4000 characters');
  check(text(manifest.author?.name, 80), 'author.name');
  check(!manifest.keywords || (Array.isArray(manifest.keywords) && manifest.keywords.length <= 25), 'more than 25 keywords');
  for (const key of ['homepage', 'repository']) check(!manifest[key] || httpsUrl(manifest[key]), `${key} is not an HTTPS URL`);
  for (const key of ['hooks', 'apps', 'mcpServers', 'skills', 'commands', 'agents']) check(!(key in manifest), `plugin.json declares ${key}`);
  const ui = manifest.extensions?.['com.openai']?.interface ?? {};
  check(text(ui.displayName, 30), 'interface.displayName is missing or over 30 characters');
  check(text(ui.shortDescription, 30), 'interface.shortDescription is missing or over 30 characters');
  check(text(ui.longDescription, 4000), 'interface.longDescription is missing or over 4000 characters');
  check(text(ui.developerName, 80), 'interface.developerName is missing or over 80 characters');
  check(text(ui.category, 80), 'interface.category');
  check(Array.isArray(ui.defaultPrompt) && ui.defaultPrompt.length >= 1 && ui.defaultPrompt.length <= 3
    && ui.defaultPrompt.every((prompt) => text(prompt, 128)), 'interface.defaultPrompt must hold 1 to 3 prompts of at most 128 characters');
  for (const key of ['websiteURL', 'supportURL', 'privacyPolicyURL', 'termsOfServiceURL']) {
    check(ui[key] === undefined || httpsUrl(ui[key]), `interface.${key} is not an HTTPS URL of at most 1024 characters`);
  }
  for (const key of ['logo', 'composerIcon']) {
    const icon = ui[key];
    check(typeof icon === 'string' && icon.startsWith('./assets/') && icon.endsWith('.svg') && !icon.includes('..'), `interface.${key} must be an SVG under ./assets/`);
    if (root && typeof icon === 'string') {
      const file = path.join(root, icon);
      check(existsSync(file) && squareViewBox(readFileSync(file, 'utf8')), `interface.${key} is not a square SVG of at least 48 units`);
    }
  }
  check(mcp.$schema === 'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json', 'mcp.json $schema');
  const servers = Object.entries(mcp.mcpServers ?? {});
  check(servers.length === 1, 'mcp.json must declare exactly one server');
  for (const [name, server] of servers) {
    check(server.type === 'streamable-http' && httpsUrl(server.url), `${name}: not a streamable-http server on HTTPS`);
    check(!('headers' in server) && !('env' in server) && !('command' in server), `${name}: headers, env or command are not allowed`);
    const auth = server.extensions?.['com.openai']?.auth ?? {};
    check(auth.type === 'oauth' && auth.client?.mode === 'dcr', `${name}: auth must be OAuth with dynamic client registration`);
    for (const key of ['authorizationUrl', 'tokenUrl', 'registrationUrl']) check(httpsUrl(auth[key]), `${name}: auth.${key} is not HTTPS`);
    check(!JSON.stringify(server).match(/secret|api[_-]?key|bearer/i), `${name}: carries something like a secret`);
  }
  return problems;
}

async function buildFolder({ commit, tag, target, prepare, source }) {
  mkdirSync(target, { recursive: true, mode: 0o700 });
  const clone = mkdtempSync(path.join(tmpdir(), 'itf-openai-plugin-'));
  try {
    const observed = await prepare(clone, commit, { source });
    const skillRoot = path.join(target, SKILL_ROOT);
    mkdirSync(skillRoot, { recursive: true, mode: 0o700 });
    copySkill({ clone, target: skillRoot, commit, rootDocuments: ROOT_DOCUMENTS });

    const icon = path.join(clone, ICON_SOURCE);
    if (!existsSync(icon)) throw new Error(`The source commit has no ${ICON_SOURCE}. Build from a commit that has the OpenAI plugin assets.`);
    mkdirSync(path.join(target, 'assets'), { mode: 0o700 });
    copyFileSync(icon, path.join(target, ICON_PATH));

    const manifest = pluginManifest(observed.skillVersion);
    const mcp = mcpManifest();
    const problems = manifestProblems(manifest, mcp, target);
    if (problems.length > 0) throw new Error(`The plugin manifest fails OpenAI's limits: ${problems.join('; ')}`);
    writeFileSync(path.join(target, 'plugin.json'), `${JSON.stringify(manifest, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
    writeFileSync(path.join(target, 'mcp.json'), `${JSON.stringify(mcp, null, 2)}\n`, { flag: 'wx', mode: 0o600 });

    // Every relative link in every shipped Markdown file must resolve inside
    // the package.
    const broken = unresolvedLinks(target, listFiles(target));
    if (broken.length > 0) throw new Error(`Shipped links do not resolve inside the package: ${broken.join(', ')}`);

    const provenance = {
      contractVersion: 'itf.openai-plugin/0.1',
      repository: REPOSITORY,
      sourceCommit: commit,
      tag,
      skillVersion: observed.skillVersion,
      mcpServer: mcp.mcpServers.itfti.url,
      // Every file in this folder except provenance.json itself.
      files: hashFiles(target, listFiles(target)),
    };
    writeFileSync(path.join(target, 'provenance.json'), `${JSON.stringify(provenance, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
    return { provenance };
  } finally {
    rmSync(clone, { recursive: true, force: true });
  }
}

export function createOpenAIPluginBuild({
  sourceRoot = defaultSourceRoot(),
  prepare = defaultPrepare,
  nodeVersion,
  treeState = defaultTreeState,
  releaseCommit = defaultReleaseCommit,
} = {}) {
  const run = createBuildRunner({
    label: 'OpenAI plugin', outputName: 'openai-plugin', sourceRoot, nodeVersion, treeState, releaseCommit,
    buildFolder: ({ commit, tag, target, source }) => buildFolder({ commit, tag, target, prepare, source }),
  });
  return async function build(options = {}) {
    const { first, release, resolved } = await run(options);
    return { status: 'built', sourceCommit: options.commit, tag: release.tag,
      skillVersion: first.provenance.skillVersion,
      fileCount: Object.keys(first.provenance.files).length + 1,
      deterministic: options.verifyDeterministic ? 'matched' : 'not-checked', output: resolved };
  };
}

async function main() {
  const options = parseBuildArguments(process.argv.slice(2),
    'Usage: node tools/openai-plugin/build.mjs --commit FULL_SHA [--output EMPTY_DIR] [--source LOCAL_CHECKOUT] [--verify-deterministic]');
  const result = await createOpenAIPluginBuild()(options);
  console.log(JSON.stringify(result, null, 2));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error?.message || 'OpenAI plugin build failed. No output was kept.');
    process.exitCode = 1;
  });
}
