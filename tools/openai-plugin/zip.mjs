#!/usr/bin/env node
// Zip a built OpenAI plugin folder reproducibly, with the package root at the
// zip root (plugin.json, mcp.json, skills/, assets/ as top-level entries). The
// archive format is the Claude build's: sorted entries, one fixed date, mode
// 0644, Node's built-in zlib only.
import { createHash } from 'node:crypto';
import { existsSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipFolder } from '../claude-plugin/zip.mjs';

export function zipPlugin(folder, date) {
  if (!existsSync(path.join(folder, 'plugin.json'))) throw new Error(`No plugin.json at the root of ${folder}`);
  return zipFolder(folder, date, { atRoot: true });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [folder, output, ...rest] = process.argv.slice(2);
  const dateIndex = rest.indexOf('--date');
  const date = dateIndex >= 0 ? rest[dateIndex + 1] : undefined;
  if (!folder || !output || !date) {
    console.error('Usage: node tools/openai-plugin/zip.mjs PLUGIN_FOLDER OUTPUT.zip --date YYYY-MM-DD');
    process.exit(2);
  }
  if (!statSync(folder).isDirectory()) throw new Error(`Not a folder: ${folder}`);
  const bytes = zipPlugin(folder, date);
  writeFileSync(output, bytes);
  console.log(JSON.stringify({ output, sha256: createHash('sha256').update(bytes).digest('hex'), bytes: bytes.length }));
}
