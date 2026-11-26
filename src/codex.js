import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';

export function listModels(executable, { launch = spawn, timeoutMs = 20_000 } = {}) {
  const child = launch(executable, ['app-server'], { stdio: ['pipe', 'pipe', 'ignore'] });
  const lines = createInterface({ input: child.stdout });
  const models = new Map();
  const cursors = new Set();

  return new Promise((resolve, reject) => {
    let requestId = 0;
    let finished = false;
    const deadline = setTimeout(() => finish(new Error('Codex App Server timed out.')), timeoutMs);

    function finish(error) {
      if (finished) return;
      finished = true;
      clearTimeout(deadline);
      lines.close();
      child.stdin.end();
      child.kill();
      if (error) reject(error);
      else resolve([...models.values()]);
    }

    function send(message) {
      child.stdin.write(JSON.stringify(message) + '\n');
    }

    function request(method, params) {
      send({ id: ++requestId, method, params });
    }

    function requestPage(cursor) {
      request('model/list', { includeHidden: false, limit: 100, ...(cursor ? { cursor } : {}) });
    }

    child.once('error', finish);
    child.stdin.on('error', finish);
    child.once('close', code => finish(new Error(`Codex App Server exited (status ${code}).`)));
    lines.on('line', line => {
      let response;
      try {
        response = JSON.parse(line);
      } catch {
        return;
      }
      if (response?.id !== requestId) return;
      if (response.error) {
        const method = requestId === 1 ? 'initialize' : 'model/list';
        finish(new Error(`${method}: ${response.error.message ?? 'Codex request failed.'}`));
        return;
      }
      if (requestId === 1) {
        send({ method: 'initialized' });
        requestPage();
        return;
      }

      const page = response.result;
      if (!Array.isArray(page?.data)) {
        finish(new Error('Codex returned an invalid model list.'));
        return;
      }
      for (const entry of page.data) {
        if (entry?.hidden || typeof entry?.model !== 'string' || !entry.model) continue;
        const id = entry.model;
        const name = typeof entry.displayName === 'string' ? entry.displayName : id;
        if (!models.has(id)) models.set(id, { id, name });
      }
      const cursor = page.nextCursor;
      if (typeof cursor !== 'string' || cursor === '') {
        finish();
      } else if (cursors.has(cursor)) {
        finish(new Error('Codex repeated a model list cursor.'));
      } else {
        cursors.add(cursor);
        requestPage(cursor);
      }
    });
    request('initialize', { clientInfo: { name: 'zotero-paper-agent', version: '0.1.0' } });
  });
}
