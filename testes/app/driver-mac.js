// A mesma conversa de driver.js, no Mac: o app montado com a feature "teste" recebe teclado e mouse pela própria janela.
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const espera = t => new Promise(r => setTimeout(r, t));
const APP = process.env.LAUDA || path.join(__dirname, '../../src-tauri/target/release/bundle/macos/Lauda.app');
const FOTOS = process.env.FOTOS || path.join(__dirname, 'fotos');
const CMD = 1 << 20, SHIFT = 1 << 17, ALT = 1 << 19;
// posição de cada tecla no teclado americano
const COD = {}; Object.entries({ a: 0, s: 1, d: 2, f: 3, h: 4, g: 5, z: 6, x: 7, c: 8, v: 9, b: 11, q: 12, w: 13, e: 14, r: 15, y: 16, t: 17, 1: 18, 2: 19, 3: 20, 4: 21, 6: 22, 5: 23, '=': 24, 9: 25, 7: 26, '-': 27, 8: 28, 0: 29, ']': 30, o: 31, u: 32, '[': 33, i: 34, p: 35, l: 37, j: 38, "'": 39, k: 40, ';': 41, '\\': 42, ',': 43, '/': 44, n: 45, m: 46, '.': 47, ' ': 49 }).forEach(([k, c]) => { COD[k] = [c, 0]; if (/[a-z]/.test(k)) COD[k.toUpperCase()] = [c, SHIFT]; });
[...'!@#$%^&*()_+{}|:"<>?'].forEach((k, i) => { COD[k] = [COD[[...'1234567890-=[]\\;\',./'][i]][0], SHIFT]; });
const TECLA = { Enter: ['\r', 36], '\n': ['\r', 36], Tab: ['\t', 48], Back: ['\x7f', 51], Esc: ['\x1b', 53], End: ['\uF72B', 119], Left: ['\uF702', 123], Right: ['\uF703', 124] };

module.exports = async (nome, fn) => {
  let ruim = 0, n = 0, num = 0; const porta = 4700 + Math.floor(Math.random() * 200);
  const rq = async b => { const v = await (await fetch('http://127.0.0.1:' + porta, { method: 'POST', body: JSON.stringify(b) })).json(); if (v && v.erro) throw new Error(v.erro); return v; };
  const ok = (t, x, g) => { n++; if (!x) ruim++; console.log(x ? 'ok    ' : 'FALHA ', nome + ': ' + t, x ? '' : JSON.stringify(g ?? null).slice(0, 600)); };
  const tela = f => { try { fs.mkdirSync(FOTOS, { recursive: true }); execFileSync('screencapture', ['-x', ...(num ? ['-l' + num] : []), path.join(FOTOS, nome + '-' + f + '.png')], { stdio: 'inherit' }); } catch (e) { console.log(nome + ': sem foto, ' + e.message.split('\n')[0]); } };
  try {
    execFileSync('open', ['-n', '-F', '--env', 'LAUDA_TESTE=' + porta, APP]);
    let j; for (let i = 0; i < 60 && !j; i++) { await espera(500); j = await rq({ faz: 'frente' }).catch(() => null); }
    if (!j) { tela('sem-resposta'); throw new Error('o app não abriu'); }
    const ex = async (f, ...a) => { const r = JSON.parse(await rq({ js: `JSON.stringify((()=>{try{return{v:(${f}).apply(null,${JSON.stringify(a)})}}catch(e){return{e:String(e)}}})())` })); if (r.e) throw new Error(r.e); return r.v; };
    for (let i = 0; i < 40 && !(await ex(() => !!window.__app).catch(() => false)); i++) await espera(250); await espera(800);
    j = await rq({ faz: 'frente' }); num = j.num; console.log(nome + ': ' + await ex(() => navigator.userAgent), JSON.stringify(j));
    let baixo = false, onde = [0, 0];
    const at = (x, y, d = 0) => ({ t: 'move', x: Math.round(x), y: Math.round(y), d }), dn = { t: 'desce' }, up = { t: 'sobe' };
    const ptr = async l => { for (const a of l) { if (a.t === 'move') { const [x0, y0] = onde, k = a.d ? 6 : 1; for (let i = 1; i <= k; i++) { onde = [x0 + (a.x - x0) * i / k, y0 + (a.y - y0) * i / k]; await rq({ faz: 'mouse', tipo: baixo ? 'arrasta' : 'move', x: onde[0], y: onde[1] }); await espera(a.d / k); } } else { baixo = a.t === 'desce'; await rq({ faz: 'mouse', tipo: a.t, x: onde[0], y: onde[1] }); await espera(20); } } };
    const box = q => ex(q => { const e = document.querySelector(q); if (!e) throw new Error('não achei ' + q); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, q);
    const click = async q => { const [x, y] = await box(q); await ptr([at(x, y), dn, up]); await espera(250); }, hover = async q => { const [x, y] = await box(q); await ptr([at(x - 3, y), at(x, y, 60)]); await espera(250); };
    const type = async t => { for (const c of t) { if (TECLA[c]) await rq({ faz: 'tecla', car: TECLA[c][0], cod: TECLA[c][1] }); else if (COD[c]) await rq({ faz: 'tecla', car: c, cod: COD[c][0], mods: COD[c][1] }); else await rq({ faz: 'texto', t: c }); await espera(8); } await espera(150); };
    const key = async (...k) => { const c = k.pop(), mods = k.reduce((m, x) => m | { Ctrl: CMD, Shift: SHIFT, Alt: ALT }[x], 0), [car, cod] = TECLA[c] || [c, COD[c][0]]; await rq({ faz: 'tecla', car, cod, mods }); await espera(200); };
    tela('janela'); await fn({ ex, w: espera, ptr, at, dn, up, click, hover, type, key, foto: async f => tela(f), ok, rq, APP });
  } catch (e) { ok('chegar ao fim', false, e.stack); tela('erro'); } finally { await rq({ faz: 'sair' }).catch(() => { }); await espera(800); }
  console.log(`${nome}: ${ruim} falhas de ${n}`); return ruim;
};
