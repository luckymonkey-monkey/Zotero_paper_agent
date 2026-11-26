import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { test } from 'node:test';
import { listModels } from '../src/codex.js';

const script = `
  const { createInterface } = require('node:readline');
  let initialized = false;
  createInterface({ input: process.stdin }).on('line', line => {
    const { method, id, params } = JSON.parse(line);
    let result;
    if (method === 'initialize') {
      result = {};
    } else if (method === 'initialized') {
      initialized = true;
      return;
    } else if (method === 'model/list' && initialized && params.includeHidden === false) {
      result = params.cursor === 'next'
        ? { data: [{ model: 'astra' }, { model: 'sol', displayName: 'Sol' }] }
        : { data: [{ model: 'astra', displayName: 'Astra' }, { model: 'hidden', hidden: true }],
            nextCursor: 'next' };
    } else {
      throw new Error('Unexpected request: ' + method);
    }
    console.log(JSON.stringify({ id, result }));
  });
`;

test('initializes the server and returns unique visible models from all pages', async () => {
  const launch = (_, __, options) => spawn(process.execPath, ['-e', script], options);
  assert.deepEqual(await listModels('codex', { launch }), [
    { id: 'astra', name: 'Astra' },
    { id: 'sol', name: 'Sol' },
  ]);
});
