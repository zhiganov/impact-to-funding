import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Lexicons } from '@atproto/lexicon';
import { tocToMermaid, tocToText } from './toc-mermaid.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const lexicons = new Lexicons();
const schemas = {};
const directory = path.join(here, 'lexicons');
for (const file of readdirSync(directory, { recursive: true }).filter((name) => name.endsWith('.json')).sort()) {
  const schema = JSON.parse(readFileSync(path.join(directory, file), 'utf8'));
  schemas[schema.id] = schema;
  lexicons.add(schema);
}

const format = 'itf.project-draft/0.1-local';
// Only record-managed fields get placeholders. They stay in memory.
const placeholderDate = '1970-01-01T00:00:00Z';
const placeholderProject = {
  uri: 'at://did:web:placeholder.invalid/org.itfti.project/3mwcj3b6uak2f',
  cid: 'bafkreifoetmfh2grx6ewkt4yojsikrgywjy3ruhph3hxf5w3bozatxwg3q',
};
const parts = {
  project: {
    id: 'org.itfti.project',
    // The holder writes offeredTo and movedTo through their own approved actions,
    // and contributors are named by the app or the MCP, never by a draft.
    omitted: ['createdAt', 'updatedAt', 'movedTo', 'offeredTo', 'contributors'],
  },
  theoryOfChange: {
    id: 'org.itfti.theoryOfChange',
    omitted: ['project', 'createdAt', 'updatedAt'],
  },
};
// Project keys use the reference TID syntax: https://atproto.com/specs/tid.
const projectUriPattern = /^at:\/\/[^/]+\/org\.itfti\.project\/[234567abcdefghij][234567abcdefghijklmnopqrstuvwxyz]{12}$/;
// A guild has one org.itfti.group record, at key "self" (itfti-website#178).
const guildUriPattern = /^at:\/\/[^/]+\/org\.itfti\.group\/self$/;
const theoryUriPattern = /^at:\/\/[^/]+\/org\.itfti\.theoryOfChange\/[234567abcdefghij][234567abcdefghijklmnopqrstuvwxyz]{12}$/;
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const MAX_FUNDING = 20;
const fundingOmitted = ['project', 'createdAt', 'updatedAt'];
const isHttps = (value) => {
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
};

// Each funding entry becomes its own org.itfti.funding record once the project
// exists. The app and the MCP fill in the project and the dates.
function checkFunding(entries, project, errors) {
  if (!Array.isArray(entries) || !entries.length) {
    errors.push('funding must be a list with at least one entry.');
    return [];
  }
  if (entries.length > MAX_FUNDING) errors.push(`funding: include at most ${MAX_FUNDING} entries.`);
  const allowed = new Set(Object.keys(schemas['org.itfti.funding'].defs.main.record.properties)
    .filter((key) => !fundingOmitted.includes(key)));
  const valid = [];
  entries.slice(0, MAX_FUNDING).forEach((entry, index) => {
    const label = `funding ${index + 1}`;
    if (!isObject(entry)) {
      errors.push(`${label} must be a JSON object.`);
      return;
    }
    const before = errors.length;
    for (const key of Object.keys(entry)) {
      if (!allowed.has(key)) errors.push(`${label}: field ${JSON.stringify(key)} is not allowed in a draft.`);
    }
    try {
      lexicons.assertValidRecord('org.itfti.funding', {
        ...entry, $type: 'org.itfti.funding', project: placeholderProject.uri, createdAt: placeholderDate,
      });
    } catch (error) {
      errors.push(`${label}: ${error.message}`);
      return;
    }
    for (const [name, value] of [['funder.website', entry.funder.website], ['funder.funderFile', entry.funder.funderFile], ['evidence', entry.evidence]]) {
      if (value !== undefined && !isHttps(value)) errors.push(`${label}: ${name} must be an https link.`);
    }
    if (entry.amount && !/^[A-Z]{3}$/.test(entry.amount.currency)) errors.push(`${label}: write the currency as a three-letter code, such as GBP.`);
    if (project?.unclaimed === true && !entry.evidence) {
      errors.push(`${label}: the project is unclaimed, so this entry needs an evidence link.`);
    }
    if (errors.length === before) valid.push(entry);
  });
  return valid;
}

function fundingLine(entry) {
  const details = [entry.programme, entry.year, entry.kind?.replaceAll('-', ' '),
    entry.amount && `${entry.amount.value.toLocaleString('en')} ${entry.amount.currency}`].filter((part) => part !== undefined && part !== '');
  return `- ${[entry.funder.name, ...details].join(' · ')} (${entry.outcome})${entry.evidence ? `. Evidence: ${entry.evidence}` : ''}`;
}

// A page started from an offered one is a new project that its new owner runs.
// The app and the MCP check the offer itself against the signed-in account.
function checkHandover(draft, errors) {
  const { movedFrom, readings } = draft.project;
  if (movedFrom !== undefined) {
    if (typeof movedFrom !== 'string' || !projectUriPattern.test(movedFrom)) {
      errors.push('project: movedFrom must be an at:// URI for one org.itfti.project record with a TID key.');
    }
    if (Object.hasOwn(draft, 'projectUri')) {
      errors.push('project: movedFrom starts a new page, so leave out projectUri.');
    }
  }
  if (Array.isArray(readings)) {
    readings.forEach((reading, index) => {
      if (isObject(reading) && typeof reading.uri === 'string' && !theoryUriPattern.test(reading.uri)) {
        errors.push(`project: reading ${index + 1} must point to one org.itfti.theoryOfChange record.`);
      }
    });
  }
}

// The app's wording, kept identical (itfti-website app/src/projects.js).
const INFERRED_ON_GUILD = 'A guild page shows only the guild’s own theory of change. This draft has a reconstructed theory of change.';

// A draft for a guild holds only the guild's own theory of change
// (itfti-website#178). The app and the MCP check the guild is the signed-in account's.
function checkGuildUri(draft, errors) {
  const uri = draft.guildUri;
  if (typeof uri !== 'string' || !guildUriPattern.test(uri)) {
    errors.push('guildUri must be an at:// URI for one org.itfti.group record with the key self.');
  } else {
    const result = lexicons.validate('com.atproto.repo.strongRef', { ...placeholderProject, uri });
    if (!result.success) errors.push(`guildUri: ${result.error.message}`);
  }
  for (const name of ['project', 'funding', 'projectUri']) {
    if (Object.hasOwn(draft, name)) errors.push(`guildUri is for a guild's theory of change, so leave out ${name}.`);
  }
  if (!Object.hasOwn(draft, 'theoryOfChange')) errors.push("guildUri is for a guild's theory of change, so include theoryOfChange.");
  else if (isObject(draft.theoryOfChange) && Object.hasOwn(draft.theoryOfChange, 'view') && draft.theoryOfChange.view !== 'stated') {
    errors.push(`theoryOfChange: ${INFERRED_ON_GUILD}`);
  }
}

// A theory says which question it answers (itfti-website#210): impact, the
// default, or flywheel, how the project keeps itself going. The lexicon lists
// these as known values, so the checker holds drafts to them.
const FOCUS_VALUES = ['impact', 'flywheel'];

// The steps of a flywheel: its nodes that aren't conditions.
const isStep = (theory) => {
  const kinds = new Map(theory.nodes.map(({ id, kind }) => [id, kind]));
  return (id) => kinds.get(id) !== 'condition';
};

// A flywheel must loop: some step must lead, through causal links between
// steps, back to itself.
export function hasLoop(theory) {
  const step = isStep(theory);
  const next = new Map();
  for (const { from, to, relation } of theory.links) {
    if (relation === 'condition' || !step(from) || !step(to)) continue;
    if (!next.has(from)) next.set(from, []);
    next.get(from).push(to);
  }
  const state = new Map();
  const visit = (id) => {
    state.set(id, 'open');
    for (const to of next.get(id) ?? []) {
      if (state.get(to) === 'open') return true;
      if (!state.has(to) && visit(to)) return true;
    }
    state.set(id, 'done');
    return false;
  };
  return theory.nodes.some(({ id }) => step(id) && !state.has(id) && visit(id));
}

// The app draws a flywheel as a circle when it is one simple loop: at least
// three steps, each with one causal link out to the next, the last back to the
// first, and every condition pointing only at steps (itfti-website#211).
// Anything else is drawn as the general diagram.
export function isSimpleLoop(theory) {
  const step = isStep(theory);
  const steps = theory.nodes.filter(({ id }) => step(id)).map(({ id }) => id);
  if (steps.length < 3) return false;
  const next = new Map();
  const into = new Set();
  for (const { from, to, relation } of theory.links) {
    if (!step(from)) {
      if (!step(to)) return false;
      continue;
    }
    if (!step(to) || relation === 'condition' || next.has(from) || into.has(to)) return false;
    next.set(from, to);
    into.add(to);
  }
  if (next.size !== steps.length) return false;
  const seen = new Set();
  let at = steps[0];
  while (!seen.has(at)) {
    seen.add(at);
    at = next.get(at);
  }
  const conditions = theory.nodes.filter(({ id }) => !step(id)).map(({ id }) => id);
  return at === steps[0] && seen.size === steps.length
    && conditions.every((id) => theory.links.some(({ from }) => from === id));
}

function checkFocus(theory, errors) {
  if (theory.focus === undefined) return;
  if (!FOCUS_VALUES.includes(theory.focus)) {
    errors.push(`theoryOfChange: focus must be "impact" or "flywheel". Leave it out for an impact theory.`);
  } else if (theory.focus === 'flywheel' && !hasLoop(theory)) {
    errors.push('theoryOfChange: a flywheel needs its links to loop back, so that the last step leads to an earlier one. This draft has no loop.');
  }
}

export function checkDraft(draft) {
  const errors = [];
  if (!isObject(draft)) return { errors: ['The draft must be a JSON object.'], output: '' };
  const wrapperFields = new Set(['format', 'project', 'theoryOfChange', 'funding', 'projectUri', 'guildUri']);
  for (const key of Object.keys(draft)) {
    if (!wrapperFields.has(key)) errors.push(`Unknown draft field ${JSON.stringify(key)}.`);
  }
  if (draft.format !== format) errors.push(`format must be "${format}".`);
  if (!['project', 'theoryOfChange', 'funding'].some((name) => Object.hasOwn(draft, name))) {
    errors.push('Include project, theoryOfChange, funding, or more than one of them.');
  }
  const funding = Object.hasOwn(draft, 'funding') ? checkFunding(draft.funding, isObject(draft.project) ? draft.project : null, errors) : [];
  if (Object.hasOwn(draft, 'projectUri')) {
    if (typeof draft.projectUri !== 'string' || !projectUriPattern.test(draft.projectUri)) {
      errors.push('projectUri must be an at:// URI for one org.itfti.project record with a TID key.');
    } else {
      const result = lexicons.validate('com.atproto.repo.strongRef', {
        ...placeholderProject, uri: draft.projectUri,
      });
      if (!result.success) errors.push(`projectUri: ${result.error.message}`);
    }
  }
  const guild = Object.hasOwn(draft, 'guildUri');
  if (guild) checkGuildUri(draft, errors);
  if (isObject(draft.project)) checkHandover(draft, errors);
  let theory;
  for (const [name, { id, omitted }] of Object.entries(parts)) {
    if (!Object.hasOwn(draft, name)) continue;
    const part = draft[name];
    if (!isObject(part)) {
      errors.push(`${name} must be a JSON object.`);
      continue;
    }
    const allowed = new Set(Object.keys(schemas[id].defs.main.record.properties)
      .filter((key) => !omitted.includes(key)));
    for (const key of Object.keys(part)) {
      if (!allowed.has(key)) errors.push(`${name}: field ${JSON.stringify(key)} is not allowed in a draft.`);
    }
    const candidate = { ...part, $type: id, createdAt: placeholderDate };
    if (name === 'theoryOfChange') candidate.project = placeholderProject;
    try {
      lexicons.assertValidRecord(id, candidate);
      if (name === 'theoryOfChange') {
        tocToMermaid(candidate);
        theory = candidate;
      }
    } catch (error) {
      errors.push(`${name}: ${error.message}`);
    }
  }
  // A theory must fit its page: the project's own on a page the account runs,
  // a reconstruction on an unclaimed one. An edit that leaves the flag out
  // keeps the page's current value, which only the app or the MCP can check.
  if (theory) checkFocus(theory, errors);
  if (theory && !guild) {
    const flag = isObject(draft.project) && Object.hasOwn(draft.project, 'unclaimed') ? draft.project.unclaimed === true
      : draft.projectUri ? undefined : false;
    if (flag === true && theory.view === 'stated') {
      errors.push('theoryOfChange: this page says you don’t run the project, so its theory of change must be your reconstruction (view "inferred"). This draft says it’s the project’s own.');
    } else if (flag === false && theory.view === 'inferred') {
      errors.push('theoryOfChange: use a stated theory of change on your project page. This draft has a reconstructed theory of change (view "inferred") and the project isn’t marked unclaimed.');
    }
  }
  if (errors.length) return { errors, output: '' };
  const flywheelNote = theory?.focus !== 'flywheel' ? ''
    : isSimpleLoop(theory) ? 'Flywheel: one simple loop, so the app draws it as a circle.\n\n'
      : 'Flywheel: not one simple loop, so the app draws it as a general diagram.\n\n';
  const output = theory
    ? `${flywheelNote}\`\`\`mermaid\n${tocToMermaid(theory)}\`\`\`\n\n${tocToText(theory)}\n`
    : 'Project draft is valid. No theory of change was supplied.\n';
  const fundingOutput = funding.length
    ? `\nFunding, each published as its own record after the project:\n${funding.map(fundingLine).join('\n')}\n` : '';
  return { errors, output: output + fundingOutput };
}

function main(args) {
  if (args.length !== 2 || args[0] !== 'check') {
    console.error('Usage: node tools/itfti-records/draft.mjs check <file>');
    return 1;
  }
  let draft;
  try {
    draft = JSON.parse(readFileSync(args[1], 'utf8'));
  } catch (error) {
    console.error(`Cannot read draft: ${error.message}`);
    return 1;
  }
  const { errors, output } = checkDraft(draft);
  if (errors.length) {
    for (const error of errors) console.error(error);
    return 1;
  }
  process.stdout.write(output);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
