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

export function checkDraft(draft) {
  const errors = [];
  if (!isObject(draft)) return { errors: ['The draft must be a JSON object.'], output: '' };
  const wrapperFields = new Set(['format', 'project', 'theoryOfChange', 'funding', 'projectUri']);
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
  if (theory) {
    const flag = isObject(draft.project) && Object.hasOwn(draft.project, 'unclaimed') ? draft.project.unclaimed === true
      : draft.projectUri ? undefined : false;
    if (flag === true && theory.view === 'stated') {
      errors.push('theoryOfChange: this page says you don’t run the project, so its theory of change must be your reconstruction (view "inferred"). This draft says it’s the project’s own.');
    } else if (flag === false && theory.view === 'inferred') {
      errors.push('theoryOfChange: use a stated theory of change on your project page. This draft has a reconstructed theory of change (view "inferred") and the project isn’t marked unclaimed.');
    }
  }
  if (errors.length) return { errors, output: '' };
  const output = theory
    ? `\`\`\`mermaid\n${tocToMermaid(theory)}\`\`\`\n\n${tocToText(theory)}\n`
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
