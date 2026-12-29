// Mac: não existe WebDriver para o WKWebView, então o app montado com a feature "teste" recebe teclado e mouse pela
// própria janela (src-tauri/src/teste_mac.rs).
const { execFileSync } = require('child_process'), path = require('path'), espera = t => new Promise(r => setTimeout(r, t));
const APP = process.env.LAUDA || path.join(__dirname, '../../src-tauri/target/release/bundle/macos/Lauda.app');
const MODS = { Ctrl: 1 << 20, Shift: 1 << 17, Alt: 1 << 19 }, SHIFT = MODS.Shift;
// posição de cada tecla no teclado americano
const COD = {}; Object.entries({ a: 0, s: 1, d: 2, f: 3, h: 4, g: 5, z: 6, x: 7, c: 8, v: 9, b: 11, q: 12, w: 13, e: 14, r: 15, y: 16, t: 17, 1: 18, 2: 19, 3: 20, 4: 21, 6: 22, 5: 23, '=': 24, 9: 25, 7: 26, '-': 27, 8: 28, 0: 29, ']': 30, o: 31, u: 32, '[': 33, i: 34, p: 35, l: 37, j: 38, "'": 39, k: 40, ';': 41, '\\': 42, ',': 43, '/': 44, n: 45, m: 46, '.': 47, ' ': 49 }).forEach(([k, c]) => { COD[k] = [c, 0]; if (/[a-z]/.test(k)) COD[k.toUpperCase()] = [c, SHIFT]; });
[...'!@#$%^&*()_+{}|:"<>?'].forEach((k, i) => { COD[k] = [COD[[...'1234567890-=[]\\;\',./'][i]][0], SHIFT]; });
const TECLA = { Enter: ['\r', 36], Tab: ['\t', 48], Back: ['\x7f', 51], Esc: ['\x1b', 53], End: ['\uF72B', 119], Left: ['\uF702', 123], Right: ['\uF703', 124], F2: ['\uF705', 120] };


async function abre() {
  const porta = 4700 + Math.floor(Math.random() * 200); let j;
  const rq = async b => { const v = await (await fetch('http://127.0.0.1:' + porta, { method: 'POST', body: JSON.stringify(b) })).json(); if (v && v.erro) throw new Error(v.erro); return v; };
  execFileSync('open', ['-n', '-F', '--env', 'LAUDA_TESTE=' + porta, APP]);
  for (let i = 0; i < 60 && !j; i++) { await espera(500); j = await rq({ faz: 'frente' }).catch(() => null); }
  if (!j) throw new Error('o app não abriu');
  // O mouse vem do sistema, como o de uma pessoa, quando a máquina deixa; se não, vai direto para a janela.
  const real = L => execFileSync('osascript', ['-l', 'JavaScript', '-e', "ObjC.import('CoreGraphics'); function run(a) { const T = { move: 5, desce: 1, sobe: 2, arrasta: 6 }; JSON.parse(a[0]).forEach(([t, x, y, ms]) => { $.CGEventPost(0, $.CGEventCreateMouseEvent($(), T[t], $.CGPointMake(x, y), 0)); delay(Math.max(ms, 12) / 1000); }); }", JSON.stringify(L.map(([t, x, y, ms]) => [t, x + j.canto[0], y + j.canto[1], ms]))], { stdio: ['ignore', 'ignore', 'inherit'] });
  const canal = {
    pronto: async ex => {
      real([['move', 300, 300, 50], ['move', 320, 310, 200]]); const e = await ex(() => __ev.ultimo || null); console.log('mouse do sistema:', JSON.stringify(e));
      if (e && Math.abs(e[1] - 320) < 3 && Math.abs(e[2] - 310) < 3) canal.passos = async L => { j = await rq({ faz: 'janela' }); real(L); await espera(60); };
    },
    rq, APP, js: js => rq({ js }), mouse: (tipo, x, y) => rq({ faz: 'mouse', tipo, x, y }), texto: t => rq({ faz: 'texto', t }),
    tecla: (k, m) => { const [car, cod, s = 0] = TECLA[k] || [k, ...COD[k]]; return rq({ faz: 'tecla', car, cod, mods: m.reduce((a, x) => a | MODS[x], s) }); },
    foto: async f => { execFileSync('screencapture', ['-x', '-l' + j.num, f], { stdio: 'inherit' }); }, fecha: () => rq({ faz: 'sair' }),
  };
  return canal;
}
module.exports = (nome, fn) => require('./conversa.js')(nome, abre, fn);
