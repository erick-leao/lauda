// Segue o idioma do computador, troca pela tela inicial sem perder a pasta e não deixa texto em português no app em inglês.
const fs = require('fs'), os = require('os'), path = require('path'), idioma = require('./trocar-idioma.js');
const D = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'lauda-'))), grava = (p, m) => { fs.mkdirSync(path.dirname(path.join(D, p)), { recursive: true }); fs.writeFileSync(path.join(D, p), m); };
grava('index.md', '# Home\n\nFirst paragraph with a [link](notes/one.md) and [[missing]].\n'); grava('notes/index.md', '# Notes\n\nText.\n');
grava('notes/one.md', '# One\n\n> [!TIP]\n> Tip text\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\n- [ ] Task\n\nInline $x$ and a note[^1].\n\n```js\nlet a = 1;\n```\n\n$$\nx\n$$\n\n```mermaid\nflowchart LR\n  A --> B\n```\n\n[^1]: Note.\n');
module.exports = () => require('./driver.js')('idioma', async t => {
  const { ex, w, click, hover, type, key, foto, ok } = t;
  // tudo que se lê na tela, fora do que veio dos arquivos: textos, dicas, rótulos e espaços para digitar
  const sobras = new Set(); let lidos = 0, criados = 0;
  const olha = async onde => {
    const r = await ex(() => {
      const L = [], pt = new Set(Object.keys(DIC).filter(k => DIC[k] !== k).map(k => k.split('§')[0])), en = new Set(Object.values(DIC)), moldes = Object.keys(DIC).filter(k => /\{0\}/.test(k) && DIC[k] !== k && k.length < 80 && k.replace(/\{\d\}|\P{L}/gu, '').length > 3 && !k.includes('\n')).map(k => new RegExp('^' + k.split(/\{\d\}/).map(x => x.replace(/[^\p{L}\p{N} ]/gu, '\\$&')).join('.+') + '$')), W = document.createTreeWalker(document.getElementById('raiz'), 5);
      while (W.nextNode()) { const n = W.currentNode; if (n.nodeType === 3) L.push(n.nodeValue); else { ['aria-label', 'title', 'placeholder', 'alt', 'data-t'].forEach(a => n.hasAttribute(a) && L.push(n.getAttribute(a))); if (n.nodeName === 'TEXTAREA') L.push(n.value); } }
      const T = L.map(x => x.trim()).filter(x => /\p{L}{2}/u.test(x)); return [T.length, [...new Set(T.filter(x => x !== 'Português' && (pt.has(x) && !en.has(x) || moldes.some(r => r.test(x)) || /[ãõçáéíóúâêôà]/i.test(x) || /\b(de|da|dos|em|para|um|uma|com|que)\b/.test(x) && !/["\\]/.test(x))))]];
    });
    lidos += r[0]; r[1].forEach(x => sobras.add(onde + ': ' + x));
  };
  // no Windows e no Mac, os recentes dos outros testes ainda estão na tela inicial, e o nome de um arquivo pode ser igual a um texto do app
  await ex(() => { const v = JSON.parse(localStorage.getItem('lauda') || '{}'); delete v.rec; localStorage.setItem('lauda', JSON.stringify(v)); });
  await idioma(ex, null); const [quer, veio] = await ex(() => [(navigator.languages || [navigator.language]).map(l => l.slice(0, 2)).find(l => l === 'pt' || l === 'en') || 'en', IDIOMA]); ok('segue o idioma do computador', quer === veio, [quer, veio]);
  await idioma(ex, 'pt'); ok('português', await ex(() => document.documentElement.lang === 'pt-BR' && document.querySelector('.home p').textContent === 'Editor de Markdown'));
  await ex(d => { __app.abrir(d); }, D); await w(700); await ex(() => { __app.open(__app.state.docs.findIndex(d => d.p === 'notes/one.md')); }); await w(400); await ex(() => { __app.renderVals().goHome(); }); await w(300); await foto('1');
  await ex(() => { const s = document.querySelector('.home select'); window.__velha = true; s.value = 'en'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await idioma.nova(ex);
  const v = await ex(() => [document.documentElement.lang, document.querySelector('.home p').textContent, __app.state.home, __app.raiz, __app.path(), __app.state.root]);
  ok('troca para inglês na tela inicial', v[0] === 'en' && v[1] === 'Markdown editor' && v[2], v); ok('volta para a mesma pasta e documento', v[3] === D && v[4] === 'notes/one.md', v); await foto('2'); await olha('início');
  await ex(() => { __app.setState({ home: false }); }); await w(300); await olha('visual'); await foto('3');
  const est = s => ex(s => { __app.setState(s); }, s);
  for (const pop of ['look', 'table', 'image', 'mm', 'more', 'lang', 'fx']) { await est({ pop }); await w(120); await olha('janela ' + pop); } await est({ pop: null });
  for (const i of [0, 1, 2, 3]) { await ex(i => { document.querySelector('header button[aria-label="Settings"]').click(); setTimeout(() => document.querySelectorAll('.ajustes nav button')[i].click(), 50); }, i); await w(200); await olha('configurações ' + i); await foto('configuracoes-' + i); await key('Esc'); }
  await ex(() => { document.querySelector('.doc td').scrollIntoView({ block: 'center' }); }); await w(150); await hover('.doc td'); await olha('tabela'); await hover('.tc.gr.col'); await w(300); await olha('coluna'); await hover('.doc td:nth-child(2)'); await hover('.tc.gr.row'); await w(300); await olha('linha');
  await ex(() => { __app.viz.querySelector('td').focus?.(); const s = getSelection(); __app.viz.focus(); s.collapse(__app.viz.querySelector('td').firstChild, 0); __app.sync(); __app.setState({ pop: 'table' }); }); await w(150); await olha('menu da tabela'); await est({ pop: null });
  await hover('.doc pre'); await w(200); await olha('código'); await est({ ask: 'other.md' }); await w(100); await olha('pergunta'); await est({ ask: null, sv: 'erro' }); await w(100); await olha('não salvo'); await est({ sv: 'ok' });
  await ex(() => { __app.making('doc', ''); }); await w(150); await olha('novo documento'); await key('Esc'); await ex(() => { __app.making('dir', ''); }); await w(150); await olha('nova pasta'); await key('Esc');
  await ex(() => { document.querySelector('.addr').click(); }); await w(150); await olha('criar em'); await est({ pop: null }); await est({ finding: true }); await w(150); await olha('busca'); await est({ q: 'zzz' }); await w(150); await olha('busca vazia'); await est({ finding: false, q: '' });
  for (const mode of ['codigo', 'dividido', 'visual']) { await est({ mode }); await w(300); await olha(mode); }
  // editor de diagramas: cada tipo com o modelo dele, cada objeto e ligação com cada menu aberto
  await ex(() => { __app.openDg(0); }); await w(1500); await foto('4'); const dg = s => ex(s => { __dg.setState(s); }, s), tipos = await ex(() => [...document.querySelectorAll('.nada')].length || Object.keys(DIC).filter(k => /^(flowchart|sequenceDiagram|stateDiagram|classDiagram|erDiagram|mindmap|C4Context|gantt|pie|timeline)/.test(k)).map(k => DIC[k].replace('{0}', '2027-01-04')));
  ok('modelos dos dez tipos', tipos.length === 10, tipos.length);
  for (const src of tipos) {
    const nome = src.split(/\s/)[0]; await ex(s => { __dg.set(s, { sel: null }); }, src); await w(700); await olha(nome); const e = await ex(() => [__dg.state.err, __dg.kind, __dg.M ? [...__dg.M.nodes.keys()].filter(i => !i.startsWith('[*]')) : []]); ok('modelo ' + nome + ' desenha', !e[0], e);
    const novo = await ex(() => { if (!__dg.M || !document.querySelector('[data-paleta]')) return null; return __dg.opts().map(q => q[0]); }).catch(() => null);
    if (e[2].length) for (const sel of [{ t: 'n', id: e[2][0] }, { t: 'e', i: 0 }]) {
      await dg({ sel, pick: null }); await w(80); await olha(nome + ' ' + sel.t);
      for (const k of ['shape', 'color', 'fields', 'link', 'line', 'move', 'ends', 'rel', 'msg', 'ca', 'cb', 'ecolor', 'details', 'boundary', 'new']) { await dg({ pick: { k } }); await w(30); await olha(nome + ' ' + sel.t + ' ' + k); } await dg({ pick: null });
    }
    if (novo) criados += Math.min(4, novo.length); if (novo) for (const q of novo.slice(0, 4)) { await ex(q => { __dg.make(null, q); }, q); await w(450); const r = await ex(() => __dg.state.err); if (r) ok('criar ' + q + ' em ' + nome, false, [r, await ex(() => __dg.src)]); }
    await olha(nome + ' depois de criar'); await dg({ sel: null, pick: null });
  }
  await ex(s => { __dg.set(s, { sel: null }); }, tipos[0]); await w(700); await ex(() => { __dg.setState({ sel: { t: 'm', ids: ['A', 'B'] } }); }); await w(100); await olha('vários'); await ex(() => { __dg.addGroup(); }); await w(700); await olha('grupo');
  for (const k of ['in', 'gdir', 'color', 'link']) { await dg({ pick: { k } }); await w(50); await olha('grupo ' + k); } await dg({ pick: null });
  await ex(s => { __dg.set(s, { sel: null }); }, 'C4Container\n  System_Boundary(store, "Store") {\n    Container(site, "Site", "Vue", $link="#one")\n  }'); await w(700); await dg({ sel: { t: 'n', id: 'store' } }); await w(100); await olha('limite do C4'); for (const k of ['in', 'color', 'link', 'boundary', 'details']) { await dg({ pick: { k } }); await w(50); await olha('limite do C4 ' + k); } await dg({ pick: null }); await dg({ sel: { t: 'n', id: 'site' } }); await w(100); await olha('objeto do C4 com link'); await dg({ sel: null, modeOpen: true }); await w(100); await olha('posições do C4'); await dg({ modeOpen: false });
  for (const s of [{ gal: true }, { gal: false, modeOpen: true }, { modeOpen: false, kindOpen: true }, { kindOpen: false, warn: true }, { warn: false, code: true }]) { await dg(s); await w(120); await olha('diagrama ' + JSON.stringify(s)); }
  await foto('5'); ok('cria objetos novos em cada tipo (' + criados + ')', criados >= 12, criados); ok('nada em português no app em inglês (' + lidos + ' textos lidos)', !sobras.size, [...sobras]);
  if (sobras.size) console.log([...sobras].join('\n'));
  await ex(() => { __dg.setState({ code: false }); }); await ex(() => { __app.closeDg(); }); await w(300);
  await idioma(ex, 'pt'); ok('volta ao português', await ex(() => IDIOMA) === 'pt');
});
if (require.main === module) module.exports().then(r => process.exit(r ? 1 : 0));
