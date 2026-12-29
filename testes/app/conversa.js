// Roda os testes no app já aberto. Cada sistema entrega um canal com as mesmas ações:
// js(texto), mouse(tipo, x, y), tecla(k, [Ctrl|Shift|Alt]), texto(t), foto(arquivo), fecha().
// No Mac, Ctrl vira ⌘.
const fs = require('fs'), path = require('path'), idioma = require('./trocar-idioma.js'), espera = t => new Promise(r => setTimeout(r, t));
const FOTOS = process.env.FOTOS || path.join(__dirname, 'fotos');

module.exports = async (nome, abre, fn) => {
  let ruim = 0, n = 0, c; const ok = (t, x, g) => { n++; if (!x) ruim++; console.log(x ? 'ok    ' : 'FALHA ', nome + ': ' + t, x ? '' : JSON.stringify(g ?? null).slice(0, 600)); };
  const foto = async f => { if (c) try { fs.mkdirSync(FOTOS, { recursive: true }); await c.foto(path.join(FOTOS, nome + '-' + f + '.png')); } catch (e) { console.log(nome + ': sem foto, ' + e.message.split('\n')[0]); } };
  try {
    c = await abre();
    const ex = async (f, ...a) => { const r = JSON.parse(await c.js(`JSON.stringify((()=>{try{return{v:(${f}).apply(null,${JSON.stringify(a)})}}catch(e){return{e:String(e)}}})())`)); if (r.e) throw new Error(r.e); return r.v; };
    for (let i = 0; i < 40 && !(await ex(() => !!window.__app).catch(() => false)); i++) await espera(250); await espera(800); await idioma(ex, 'pt'); console.log(nome + ': ' + await ex(() => navigator.userAgent));
    await ex(() => { window.__ev = {}; ['pointermove', 'pointerdown', 'pointerup', 'pointerleave', 'mouseout'].forEach(t => addEventListener(t, e => { __ev[t] = (__ev[t] || 0) + 1; __ev.ultimo = [t, e.clientX, e.clientY, String(e.target.className.baseVal ?? e.target.className)]; }, true)); }); if (c.pronto) await c.pronto(ex);
    let baixo = false, onde = [0, 0];
    const at = (x, y, d = 0) => ({ t: 'move', x: Math.round(x), y: Math.round(y), d }), dn = { t: 'desce' }, up = { t: 'sobe' };
    const ptr = async l => {
      const passos = [];
      for (const a of l) {
        if (a.t !== 'move') { baixo = a.t === 'desce'; passos.push([a.t, ...onde, 20]); continue; }
        const [x0, y0] = onde, k = a.d ? 6 : 1; for (let i = 1; i <= k; i++) { onde = [x0 + (a.x - x0) * i / k, y0 + (a.y - y0) * i / k]; passos.push([baixo ? 'arrasta' : 'move', ...onde, a.d / k]); }
      }
      if (c.passos) await c.passos(passos); else for (const [t, x, y, ms] of passos) { await c.mouse(t, x, y); await espera(ms); }
    };
    const box = q => ex(q => { const e = document.querySelector(q); if (!e) throw new Error('não achei ' + q); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, q);
    const click = async q => { const [x, y] = await box(q); await ptr([at(x, y), dn, up]); await espera(250); }, hover = async q => { const [x, y] = await box(q); await ptr([at(x - 3, y), at(x, y, 60)]); await espera(250); };
    // No Mac as teclas esperam numa fila e o texto pronto (ç, ã) entra direto: só escreve quando as teclas de antes já chegaram à página.
    const teclas = () => ex(() => window.__teclas ?? null), type = async t => {
      await ex(() => { if (window.__teclas === undefined) { window.__teclas = 0; addEventListener('keydown', () => { window.__teclas++; }, true); } }); let falta = await teclas();
      for (const k of t) {
        if (k === '\n') { await c.tecla('Enter', []); falta++; } else if (/[ -~]/.test(k)) { await c.tecla(k, []); falta++; } else { for (let i = 0; i < 100 && await teclas() < falta; i++) await espera(50); await c.texto(k); falta = Math.max(falta, await teclas()); }
        await espera(8);
      }
      for (let i = 0; i < 100 && await teclas() < falta; i++) await espera(50); await espera(150);
    };
    const key = async (...k) => { const q = k.pop(); await c.tecla(q, k); await espera(200); };
    await foto('janela'); await fn({ ex, w: espera, ptr, at, dn, up, click, hover, type, key, foto, ok, canal: c });
  } catch (e) { ok('chegar ao fim', false, e.stack); if (c) console.log(nome + ': mouse na página', await c.js('JSON.stringify(window.__ev)').catch(() => '')); await foto('erro'); } finally { if (c) await c.fecha().catch(() => { }); await espera(1500); }
  console.log(`${nome}: ${ruim} falhas de ${n}`); return ruim;
};
