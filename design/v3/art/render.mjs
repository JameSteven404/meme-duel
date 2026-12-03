// node design/v3/art/render.mjs 9436
// Tham số là cổng DevTools của Edge đã mở bằng hồ sơ riêng.
import { readFile, writeFile } from 'node:fs/promises';

const port = Number(process.argv[2]);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('Cần cổng DevTools của hồ sơ Edge tạm.');
const endpoint = 'http://127.0.0.1:' + port;
const tab = await fetch(endpoint + '/json/new?about:blank', { method: 'PUT' }).then(response => response.json());
const socket = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});
let nextId = 0;
const painters = (await readFile(new URL('./paint.mjs', import.meta.url), 'utf8')).replace(/^export /gm, '');

try {
  for (const [name, quality] of [['chamber', .86], ['basalt', .85], ['seal', .9], ['icon', .92]]) {
    const id = ++nextId;
    const result = await new Promise((resolve, reject) => {
      const signal = AbortSignal.timeout(30000);
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
      socket.addEventListener('message', function onMessage(event) {
        const packet = JSON.parse(event.data);
        if (packet.id !== id) return;
        socket.removeEventListener('message', onMessage);
        if (packet.error || packet.result.exceptionDetails) reject(Error(JSON.stringify(packet.error ?? packet.result.exceptionDetails)));
        else resolve(packet.result.result.value);
      }, { signal });
      const expression = '(() => {' + painters + '\nreturn ' + name + '().toDataURL("image/webp",' + quality + ')})()';
      socket.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, returnByValue: true } }));
    });
    const file = new URL('./' + name + '.webp', import.meta.url);
    await writeFile(file, Buffer.from(result.split(',')[1], 'base64'));
    console.log(file.pathname);
  }
} finally {
  socket.close();
  await fetch(endpoint + '/json/close/' + tab.id);
}
