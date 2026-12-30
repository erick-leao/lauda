// As configurações: abrem no meio da tela pela engrenagem ou pelo atalho, valem na hora, ficam lembradas e não deixam o teclado escapar para trás.
const fs = require('fs'), os = require('os'), path = require('path'), idioma = require('./trocar-idioma.js'), ate = require('./ate.js');
const D = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'lauda-'))), rd = () => fs.readFileSync(path.join(D, 'index.md'), 'utf8');
const O = '# Linhas\n\nTexto.\n\n```mermaid\nflowchart LR\n  A e1@--> B\n  B e2@--> C\n  C e3@--> D\n  e1@{ animation: slow }\n  e2@{ animation: fast }\n  e3@{ step: 1 }\n```\n';
module.exports = () => require('./driver.js')('ajustes', async t => {
  const { ex, w, ptr, at, dn, up, click, type, key, foto, ok } = t;
  fs.writeFileSync(path.join(D, 'index.md'), O); await ex(d => { __app.abrir(d); }, D); await w(2500);
  const aberta = () => ex(() => !!document.querySelector('.ajustes')), menu = async n => { await click(`.ajustes nav button:nth-of-type(${n})`); await w(100); };
  const lembra = k => ex(k => JSON.parse(localStorage.getItem('lauda') || '{}')[k], k), tema = () => ex(() => document.querySelector('.app').dataset.theme);
  // duas olhadas nas linhas, para ver se elas andaram, e se a bolinha está no desenho
  const linhas = async () => { const v = () => ex(() => [...document.querySelectorAll('.doc svg.dgv path[data-edge]')].map(p => getComputedStyle(p).strokeDashoffset)), a = await v(); await w(400); const b = await v(); return [a.map((x, i) => x !== b[i]), await ex(() => getComputedStyle(document.querySelector('.doc .edge-step-dot')).display !== 'none')]; };
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  let l = await linhas(); ok('as linhas animadas andam', igual(l, [[true, true, false], true]), l);
  await click('header button[aria-label="Configurações"]'); const m = await ex(() => { const r = document.querySelector('.ajustes').getBoundingClientRect(); return [r.x + r.width / 2 - innerWidth / 2, r.y + r.height / 2 - innerHeight / 2, [...document.querySelectorAll('.ajustes nav button')].map(b => b.textContent.trim())]; });
  ok('a engrenagem abre as configurações no meio da tela, com os menus', Math.abs(m[0]) < 2 && Math.abs(m[1]) < 2 && igual(m[2], ['Geral', 'Aparência', 'Diagramas', 'Laudinho']), m); await foto('geral');
  await menu(3); await foto('diagramas'); await click('.ajustes [role=switch]'); l = await linhas(); ok('desligar para as linhas e a bolinha na hora', igual(l, [[false, false, false], false]), l); ok('e fica lembrado', await lembra('linhas') === false, await lembra('linhas'));
  await click('.ajustes [role=switch]'); l = await linhas(); ok('ligar de novo as faz andar', igual(l, [[true, true, false], true]), l);

  await menu(2); const t0 = await tema(), outro = t0 === 'dark' ? 'light' : 'dark'; await click(`.ajustes [aria-label="Tema"] button:nth-child(${outro === 'dark' ? 2 : 1})`); ok('o tema muda por ali', await tema() === outro && await lembra('theme') === outro, [t0, await tema()]); await foto('aparencia');
  await click(`.ajustes [aria-label="Tema"] button:nth-child(${t0 === 'dark' ? 2 : 1})`);

  await key('Ctrl', 'k'); ok('os atalhos do documento esperam', await aberta() && !await ex(() => !!document.querySelector('.q')));
  for (let i = 0; i < 16; i++) await key('Tab'); ok('o Tab não sai da janela', await ex(() => !!document.activeElement.closest('.ajustes')), await ex(() => document.activeElement.outerHTML.slice(0, 200)));
  await key('Esc'); ok('Esc fecha', !await aberta());

  // o clique depois da última letra põe o cursor no fim da linha; a tecla End não serve, porque no Mac ela não move o cursor
  const p = await ex(() => { const r = document.querySelector('.doc p').getBoundingClientRect(); return [r.right - 20, r.y + r.height / 2]; }); await ptr([at(...p), dn, up]); await key('Ctrl', ','); ok('o atalho também abre', await aberta());
  await ptr([at(12, 300), dn, up]); await w(200); ok('clicar fora fecha', !await aberta()); await type(' Mais.'); ok('e o cursor volta para onde estava', await ate(() => rd() === O.replace('Texto.', 'Texto. Mais.')), rd());

  await ex(() => { __app.setState({ home: true }); }); await w(200); await click('.home button[aria-label="Configurações"]'); ok('abre também na tela inicial', await aberta()); await key('Esc'); ok('Esc fecha só as configurações', !await aberta() && await ex(() => __app.state.home)); await ex(() => { __app.setState({ home: false }); }); await w(200);
  await click('header button[aria-label="Configurações"]'); await ex(() => { window.__velha = true; const s = document.querySelector('.ajustes select'); s.value = 'en'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await idioma.nova(ex); const v = await ex(() => [document.documentElement.lang, __app.state.home, __app.path()]);
  ok('trocar o idioma por ali volta ao documento', igual(v, ['en', false, 'index.md']), v); await idioma(ex, 'pt');
});
if (require.main === module) module.exports().then(r => process.exit(r ? 1 : 0));
