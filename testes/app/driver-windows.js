// Windows: o WebView2 do app de teste abre a porta de depuração (src-tauri/tauri.teste-windows.json) e a conversa é direta com ela.
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), espera = t => new Promise(r => setTimeout(r, t));
const APP = process.env.LAUDA || path.join(__dirname, '../../src-tauri/target/release/lauda.exe'), PORTA = 9333;
const VK = { Enter: 13, Tab: 9, Back: 8, Esc: 27, End: 35, Left: 37, Right: 39, F2: 113 }, NOME = { Back: 'Backspace', Esc: 'Escape', Left: 'ArrowLeft', Right: 'ArrowRight' }, MODS = { Alt: 1, Ctrl: 2, Shift: 8 };

async function abre() {
  const app = process.env.LAUDA_PORTA ? null : spawn(APP, [], { stdio: 'inherit' }), porta = process.env.LAUDA_PORTA || PORTA; let p;
  for (let i = 0; i < 60 && !p; i++) { await espera(500); p = await fetch('http://127.0.0.1:' + porta + '/json/list').then(r => r.json()).then(l => l.find(x => x.type === 'page')).catch(() => null); }
  if (!p) { if (app) app.kill(); throw new Error('o WebView2 não respondeu'); }
  const ws = new WebSocket(p.webSocketDebuggerUrl), fila = new Map(); let n = 0; await new Promise((r, x) => { ws.onopen = r; ws.onerror = x; });
  ws.onmessage = e => { const m = JSON.parse(e.data), f = fila.get(m.id); if (f) { fila.delete(m.id); m.error ? f[1](new Error(m.error.message)) : f[0](m.result); } };
  const cmd = (method, params = {}) => new Promise((r, x) => { const id = ++n; fila.set(id, [r, x]); ws.send(JSON.stringify({ id, method, params })); setTimeout(() => fila.delete(id) && x(new Error(method + ' não respondeu')), 20000); });
  await cmd('Page.bringToFront');
  return {
    js: async expression => (await cmd('Runtime.evaluate', { expression, returnByValue: true, allowUnsafeEvalBlockedByCSP: false })).result.value,
    mouse: (t, x, y) => cmd('Input.dispatchMouseEvent', { type: { desce: 'mousePressed', sobe: 'mouseReleased' }[t] || 'mouseMoved', x, y, button: t === 'move' ? 'none' : 'left', buttons: t === 'desce' || t === 'arrasta' ? 1 : 0, clickCount: t === 'desce' || t === 'sobe' ? 1 : 0 }),
    texto: text => cmd('Input.insertText', { text }),
    tecla: async (k, m) => {
      const modifiers = m.reduce((a, x) => a | MODS[x], 0), text = k === 'Enter' ? '\r' : VK[k] || modifiers & 3 ? undefined : k;
      const t = { modifiers, key: NOME[k] || k, code: /^[a-z]$/i.test(k) ? 'Key' + k.toUpperCase() : VK[k] ? NOME[k] || k : '', windowsVirtualKeyCode: VK[k] || (/^[a-z0-9 ]$/i.test(k) ? k.toUpperCase().charCodeAt(0) : 0) };
      await cmd('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', ...t, text }); await cmd('Input.dispatchKeyEvent', { type: 'keyUp', ...t });
    },
    foto: async f => fs.writeFileSync(f, Buffer.from((await cmd('Page.captureScreenshot')).data, 'base64')),
    fecha: async () => { ws.close(); if (app) app.kill(); await espera(1500); },
  };
}
module.exports = (nome, fn) => require('./conversa.js')(nome, abre, fn);
