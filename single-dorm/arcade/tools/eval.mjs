import fs from 'node:fs/promises';
const port = process.argv[2] ?? '9222';
const expr = process.argv[3] ?? '1';
const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const target = list.find((entry) => entry.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }));
let id = 1; const pending = new Map();
ws.addEventListener('message', (event) => {
  const m = JSON.parse(event.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const call = (method, params = {}) => new Promise((resolve) => { const rid = id++; pending.set(rid, resolve); ws.send(JSON.stringify({ id: rid, method, params })); });
const result = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
console.log(JSON.stringify(result.result?.result?.value ?? result, null, 2));
ws.close();
