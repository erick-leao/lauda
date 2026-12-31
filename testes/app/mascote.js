// O Laudinho no app de verdade: chega pela barra e fala, digita junto sem atrapalhar o texto, vai pela mão para onde a pessoa quiser e some se ela não o quiser.
const fs = require('fs'), os = require('os'), path = require('path'), ate = require('./ate.js');
const D = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'lauda-'))), rd = () => fs.readFileSync(path.join(D, 'index.md'), 'utf8');
const O = '# Laudinho\n\nTexto.\n\n- [ ] uma\n- [ ] duas\n';
module.exports = () => require('./driver.js')('mascote', async t => {
  const { ex, w, ptr, at, dn, up, click, type, key, foto, ok } = t;
  fs.writeFileSync(path.join(D, 'index.md'), O);
  // em medidas da janela: o meio dele, onde ele pisa, a mão direita, o alto da barra e o que o balão mostra
  const olha = () => ex(() => {
    const s = document.querySelector('.mascot-layer .mascot'), barra = document.querySelector('[data-seat=bar]').getBoundingClientRect(); if (!s) return null;
    const r = s.getBoundingClientRect(), e = r.width / 140, m = s.querySelectorAll('.hands circle')[1].getBoundingClientRect(), b = document.querySelector('.balloon span');
    return { x: r.x + 70 * e, pes: r.y + 177 * e, mao: [m.x + m.width / 2, m.y + m.height / 2], barra: barra.y, fala: b ? b.textContent : '' };
  });
  const lembra = k => ex(k => (JSON.parse(localStorage.getItem('lauda') || '{}').laudinho || {})[k], k), perto = (a, b, d = 3) => Math.abs(a - b) < d;

  await ex(() => { const v = JSON.parse(localStorage.getItem('lauda') || '{}'); delete v.laudinho; localStorage.setItem('lauda', JSON.stringify(v)); });
  await ex(d => { __app.abrir(d); }, D); let v; ok('ao abrir a pasta, ele aparece em cima da barra e fala', await ate(async () => { v = await olha(); return v && v.fala.length > 3; }), v);
  ok('em pé na barra', perto(v.pes, v.barra), v); await foto('barra');

  const p = await ex(() => { const r = document.querySelector('.doc p').getBoundingClientRect(); return [r.right - 20, r.y + r.height / 2]; }); await ptr([at(...p), dn, up]); await type(' Mais.');
  ok('o texto escrito com ele por perto é gravado', await ate(() => rd() === O.replace('Texto.', 'Texto. Mais.')), rd());

  // pela mão, até o meio da janela
  await w(1500); v = await olha(); const para = [v.mao[0] - 180, v.mao[1] - 260];
  await ptr([at(...v.mao), dn, at(v.mao[0] - 60, v.mao[1] - 100, 200), at(...para, 400)]); await w(500); const g = await olha(); await foto('pela-mao');
  ok('segurado pela mão, ele vai pendurado', perto(g.mao[0], para[0], 12) && perto(g.mao[1], para[1], 12), [g, para]);
  await ptr([up]); await w(1800); const s = await olha(); await foto('solto');
  ok('solto, fica onde foi deixado', s.pes < s.barra - 80 && perto(s.x, para[0], 60) && await lembra('spot').then(x => x.place) === 'loose', [s, await lembra('spot')]);
  ok('e o texto não muda', rd() === O.replace('Texto.', 'Texto. Mais.'), rd());

  await key('Ctrl', ','); await click('.ajustes nav button:nth-of-type(4)'); await foto('ajustes');
  await click('.ajustes [aria-label="Lugar"] button:nth-child(1)'); await w(900); v = await olha(); ok('o lugar escolhido nas configurações o leva de volta à barra', perto(v.pes, v.barra), v);
  await click('.ajustes [aria-label="Versão"] button:nth-child(2)'); await w(1300); ok('a outra versão vale na hora e fica lembrada', await lembra('version') === 'sheet', await lembra('version')); await foto('folha');
  ok('no pé do menu, ele fica ao lado do apoio', await ex(() => { const j = document.querySelector('.ajustes').getBoundingClientRect(), b = document.querySelector('.ajustes .support').getBoundingClientRect(), s = document.querySelector('.ajustes .mascot').getBoundingClientRect(); return s.right < b.x + 4 && b.bottom < j.bottom && b.bottom > j.bottom - 40; }));
  await click('.ajustes [role=switch]'); await w(200); ok('desligado, some, também do pé do menu', await ex(() => !document.querySelector('.mascot') && !!document.querySelector('.ajustes .support')) && await lembra('isVisible') === false); await click('.ajustes [role=switch]');
  await click('.ajustes [aria-label="Versão"] button:nth-child(1)'); await key('Esc'); ok('ligado, volta', await ate(async () => !!(v = await olha()) && perto(v.pes, v.barra)), v);

  // o chapéu, pedido pelo pé do menu
  const aba = () => ex(() => { const a = document.querySelector('.mascot-layer .hat-brim'); if (!a) return null; const r = a.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }), placa = () => ex(() => (document.querySelector('.rabbit-sign') || {}).textContent || '');
  await w(2500); await key('Ctrl', ','); await click('.ajustes [aria-label^="Ver o que tem no chapéu"]'); let c = null; ok('um clique nele, no pé do menu, mostra o chapéu', await ate(async () => !!(c = await aba())), await olha());
  await w(2500); c = await aba(); await foto('chapeu'); await ptr([at(...c), dn, up]); ok('o clique no chapéu mostra a placa do coelho', await ate(async () => /cenoura/.test(await placa())), await placa()); await w(500); await foto('coelho');
  await ptr([at(300, 200), dn, up]); await w(700); ok('um clique fora dela recusa', !await placa(), await placa());
});
if (require.main === module) module.exports().then(r => process.exit(r ? 1 : 0));
