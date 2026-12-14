import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { inflateRawSync } from 'node:zlib';
import { zipPlugin } from '../zip.mjs';

function fixture(t) {
  const plugin = mkdtempSync(path.join(tmpdir(), 'itf-openai-zip-'));
  t.after(() => rmSync(plugin, { recursive: true, force: true }));
  mkdirSync(path.join(plugin, 'skills', 'impact-to-funding'), { recursive: true });
  mkdirSync(path.join(plugin, 'assets'));
  writeFileSync(path.join(plugin, 'plugin.json'), '{"name":"itf"}\n');
  writeFileSync(path.join(plugin, 'mcp.json'), '{"mcpServers":{}}\n');
  writeFileSync(path.join(plugin, 'assets', 'logo.svg'), '<svg/>\n');
  writeFileSync(path.join(plugin, 'skills', 'impact-to-funding', 'SKILL.md'), 'Fictional skill\n');
  return plugin;
}

function readZip(bytes) {
  const end = bytes.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const count = bytes.readUInt16LE(end + 10);
  let at = bytes.readUInt32LE(end + 16);
  const entries = [];
  for (let i = 0; i < count; i += 1) {
    const size = bytes.readUInt32LE(at + 20);
    const nameLength = bytes.readUInt16LE(at + 28);
    const offset = bytes.readUInt32LE(at + 42);
    const name = bytes.subarray(at + 46, at + 46 + nameLength).toString('utf8');
    const start = offset + 30 + bytes.readUInt16LE(offset + 26);
    entries.push({ name, data: inflateRawSync(bytes.subarray(start, start + size)).toString('utf8') });
    at += 46 + nameLength;
  }
  return entries;
}

test('the package root is the zip root', (t) => {
  const entries = readZip(zipPlugin(fixture(t), '2026-12-14'));
  assert.deepEqual(entries.map((e) => e.name), ['assets/logo.svg', 'mcp.json', 'plugin.json', 'skills/impact-to-funding/SKILL.md']);
  assert.equal(entries[2].data, '{"name":"itf"}\n');
});

test('the same folder and date give the same bytes', (t) => {
  const plugin = fixture(t);
  assert.deepEqual(zipPlugin(plugin, '2026-12-14'), zipPlugin(plugin, '2026-12-14'));
});

test('a folder without plugin.json at its root is refused', (t) => {
  const plugin = fixture(t);
  assert.throws(() => zipPlugin(path.join(plugin, 'skills'), '2026-12-14'), /No plugin\.json/);
});
