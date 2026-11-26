#!/usr/bin/env node

import { execFileSync } from 'node:child_process';
import { accessSync, constants, readFileSync, statSync } from 'node:fs';
import { delimiter, extname, isAbsolute, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { listModels } from '../src/codex.js';

const prompts = new Map([
  ['overview', '论文速读'],
  ['novelty', '创新与消融'],
  ['compare', '多论文比较'],
  ['note', '阅读笔记'],
]);

const usage = `Usage:
  zotero-paper-agent doctor [--codex PATH]
  zotero-paper-agent models [--codex PATH]
  zotero-paper-agent prompt [NAME]

Commands:
  doctor  Show the Codex executable, version and available model count.
  models  List the models returned by Codex App Server.
  prompt  List paper-reading templates or print the selected template.
`;

function findCodex(command) {
  const windows = process.platform === 'win32';
  const name = windows && !extname(command) ? `${command}.exe` : command;
  const candidates = isAbsolute(name) || name.includes('/') || (windows && name.includes('\\'))
    ? [resolve(name)]
    : (process.env.PATH ?? '').split(delimiter).filter(Boolean).map(dir => resolve(dir, name));
  for (const candidate of candidates) {
    try {
      accessSync(candidate, constants.X_OK);
      if (statSync(candidate).isFile()) return candidate;
    } catch {
      continue;
    }
  }
  throw new Error(`Codex executable not found: ${command}. Use --codex to provide its path.`);
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { codex: { type: 'string' }, help: { type: 'boolean', short: 'h' } },
  });
  const [command, name, ...extra] = positionals;
  if (values.help || command === undefined) {
    process.stdout.write(usage);
    return;
  }
  if (command === 'prompt' && extra.length === 0 && values.codex === undefined) {
    if (name === undefined) {
      for (const [key, label] of prompts) console.log(`${key}\t${label}`);
      return;
    }
    if (!prompts.has(name)) throw new Error(`Unknown prompt: ${name}`);
    process.stdout.write(readFileSync(new URL(`../prompts/${name}.md`, import.meta.url), 'utf8'));
    return;
  }
  if (!['doctor', 'models'].includes(command) || name !== undefined) {
    throw new Error('Use --help to see available commands.');
  }

  const executable = findCodex(values.codex ?? process.env.CODEX_PATH ?? 'codex');
  if (command === 'doctor') {
    const version = execFileSync(executable, ['--version'], {
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 10_000,
    }).trim();
    console.log(`Codex CLI: ${executable}\nVersion: ${version}`);
  }

  const models = await listModels(executable);
  if (models.length === 0) throw new Error('Codex App Server returned no models.');
  if (command === 'doctor') console.log(`Available models: ${models.length}`);
  for (const { id, name: label } of models) console.log(`${id}\t${label}`);
}

try {
  await main();
} catch (error) {
  console.error(`zotero-paper-agent: ${error.message}`);
  process.exitCode = 1;
}
