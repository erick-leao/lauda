// Comentários do Markdown só aparecem no modo Código, e nenhum se perde quando o texto em volta muda no Visual.
const fs = require('fs'), os = require('os'), path = require('path');
const D = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'lauda-'))), rd = () => fs.readFileSync(path.join(D, 'index.md'), 'utf8');
const O = '<!-- licença -->\n# Título\n\nPrimeiro.\n\n<!-- entre\n\nos dois -->\n\nSegundo <!-- no meio --> fim.\n\n- um <!-- no item -->\n- dois\n\nÚltimo.\n\n<!-- no fim -->\n';
module.exports = () => require('./driver.js')('comentarios', async t => {
  const { ex, w, click, type, key, foto, ok } = t;
  const cursor = (texto, fim) => ex((texto, fim) => { const v = __app.viz, W = document.createTreeWalker(v, 4); v.focus(); while (W.nextNode()) { const i = W.currentNode.nodeValue.indexOf(texto); if (i >= 0) { getSelection().collapse(W.currentNode, i + (fim ? texto.length : 0)); __app.sync(); return; } } throw new Error('sem ' + texto); }, texto, fim);
  const volta = async () => { fs.writeFileSync(path.join(D, 'index.md'), O); await ex(() => { __app.reler(); }); await w(400); }, todos = m => ['<!-- licença -->', '<!-- entre\n\nos dois -->', '<!-- no meio -->', '<!-- no item -->', '<!-- no fim -->'].filter(c => m.split(c).length !== 2);
  fs.writeFileSync(path.join(D, 'index.md'), O); await ex(d => { __app.abrir(d); }, D); await w(700);
  const lido = await ex(() => __app.viz.innerText); ok('não aparecem no Visual', /Primeiro/.test(lido) && !/licença|entre|no meio|no item|no fim|<!--/.test(lido), lido); await foto('1');
  const topo = await ex(() => getComputedStyle(__app.viz.querySelector('h1')).marginTop); ok('o título continua no alto', topo === '0px', topo);
  await cursor('Primeiro.', true); await type(' Mais'); await w(900); ok('escrever perto não mexe neles', rd() === O.replace('Primeiro.', 'Primeiro. Mais'), rd()); await volta();
  await cursor('Segundo'); await key('Back'); await w(900); let m = rd(); ok('juntar dois parágrafos guarda o que havia entre eles', !todos(m).length && /Primeiro\.Segundo/.test(m), m); await volta();
  await cursor(' fim.'); await key('Back'); await w(900); m = rd(); ok('apagar ao lado de um não o leva junto', !todos(m).length, m); await volta();
  await cursor('Segundo'); await click('[role=toolbar] button[aria-label^="Título 2"]'); await w(900); m = rd(); ok('virar título guarda o do meio', !todos(m).length && /## Segundo <!-- no meio --> fim\./.test(m), m); await volta();
  await cursor('Segundo'); await click('[role=toolbar] button[aria-label="Lista"]'); await w(900); m = rd(); ok('lista nova num documento que já tem outra', !todos(m).length && /- Segundo <!-- no meio --> fim\./.test(m) && /Último\./.test(m), m); await volta();
  await cursor('um'); await click('[role=toolbar] button[aria-label="Lista"]'); await w(900); m = rd(); ok('sair da lista guarda o do item', !todos(m).length && /- dois/.test(m) && /Último\./.test(m), m); await volta();
  const oferece = async () => { await click('button[aria-label="Mais opções"]'); await w(200); const r = await ex(() => [...document.querySelectorAll('.pop button')].some(b => b.textContent.trim().startsWith('Comentário'))); return r; };
  await cursor('Primeiro.', true); ok('o menu do Visual não oferece comentário', !await oferece()); await key('Esc');
  await click('.app header [role=group] button:nth-of-type(2)'); await w(300); await ex(() => { const a = __app.ta; a.focus(); a.setSelectionRange(0, 0); }); ok('aparecem no Código', (await ex(() => __app.ta.value)) === O);
  ok('o menu do Código oferece', await oferece()); await foto('2');
});
if (require.main === module) module.exports().then(r => process.exit(r ? 1 : 0));
