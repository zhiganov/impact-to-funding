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
    omitted: ['createdAt', 'updatedAt', 'movedTo', 'contributors', 'readings'],
  },
  theoryOfChange: {
    id: 'org.itfti.theoryOfChange',
    omitted: ['project', 'createdAt', 'updatedAt'],
  },
};
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

export function checkDraft(draft) {
  const errors = [];
  if (!isObject(draft)) return { errors: ['The draft must be a JSON object.'], output: '' };
  const wrapperFields = new Set(['format', 'project', 'theoryOfChange', 'projectUri']);
  for (const key of Object.keys(draft)) {
    if (!wrapperFields.has(key)) errors.push(`Unknown draft field ${JSON.stringify(key)}.`);
  }
  if (draft.format !== format) errors.push(`format must be "${format}".`);
  if (!Object.hasOwn(draft, 'project') && !Object.hasOwn(draft, 'theoryOfChange')) {
    errors.push('Include project, theoryOfChange, or both.');
  }
  if (Object.hasOwn(draft, 'projectUri')) {
    if (typeof draft.projectUri !== 'string'
      // Project keys use the reference TID syntax: https://atproto.com/specs/tid.
      || !/^at:\/\/[^/]+\/org\.itfti\.project\/[234567abcdefghij][234567abcdefghijklmnopqrstuvwxyz]{12}$/.test(draft.projectUri)) {
      errors.push('projectUri must be an at:// URI for one org.itfti.project record with a TID key.');
    } else {
      const result = lexicons.validate('com.atproto.repo.strongRef', {
        ...placeholderProject, uri: draft.projectUri,
      });
      if (!result.success) errors.push(`projectUri: ${result.error.message}`);
    }
  }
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
  if (errors.length) return { errors, output: '' };
  const output = theory
    ? `\`\`\`mermaid\n${tocToMermaid(theory)}\`\`\`\n\n${tocToText(theory)}\n`
    : 'Project draft is valid. No theory of change was supplied.\n';
  return { errors, output };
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
