// Criar, trocar e desfazer listas em um documento que já tem lista: nada pode sumir da tela nem do arquivo.
// Cada caso: nome, documento, texto onde fica o cursor, botão (null digita "- ") e o arquivo esperado (null confere só se todas as palavras continuam lá).
const fs = require('fs'), os = require('os'), path = require('path');
const D = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'lauda-'))), rd = p => fs.readFileSync(path.join(D, p), 'utf8');
const LISTA = '# Compras\n\nAntes\n\n- pão\n- leite\n\nMeio\n\nFim\n';
const DOBRA = '# Dobra\n\n<details open>\n<summary>Mais</summary>\n\n- um\n- dois\n\nDentro\n\n</details>\n\nFim\n';
const NUM = '# Num\n\n1. um\n2. dois\n\nFim\n', SUB = '# Sub\n\n- um\n  - sub\n    - neto\n  - outro\n- dois\n\nFim\n', CITA = '# Cita\n\n> um\n>\n> dois\n\nFim\n';
const CASOS = [
  ['botão de lista', LISTA, 'Meio', 'ul', LISTA.replace('\n\nMeio', '\n- Meio')],
  ['botão de lista numerada', LISTA, 'Fim', 'ol', LISTA.replace('Fim', '1. Fim')],
  ['botão de tarefas', LISTA, 'Fim', 'task', LISTA.replace('Fim', '- [ ] Fim')],
  ['desfazer a lista', LISTA, 'leite', 'ul', LISTA.replace('- leite', '\nleite').replace('\n\n\n', '\n\n')],
  ['trocar o primeiro item para numerada', LISTA, 'pão', 'ol', LISTA.replace('- pão\n', '1. pão\n\n')],
  ['trocar o último item para numerada', LISTA, 'leite', 'ol', LISTA.replace('- leite', '\n1. leite')],
  ['trocar um item de numerada para tarefa', NUM, 'dois', 'task', NUM.replace('2. dois', '\n- [ ] dois')],
  ['subir um item de dentro de outro', SUB, 'sub', 'ul', '# Sub\n\n- um\n- sub\n  - neto\n  - outro\n- dois\n\nFim\n'],
  ['numerar um item de dentro de outro', SUB, 'outro', 'ol', null],
  ['lista dentro de citação', CITA, 'dois', 'ul', CITA.replace('dois', '- dois')],
  ['desfazer a citação', CITA.replace('um', '**um**').replace('dois', 'dois\n> três'), 'três', 'q', '# Cita\n\n**um**\n\ndois\ntrês\n\nFim\n'],
  ['citação em um item', LISTA, 'leite', 'q', null],
  ['digitar "- "', LISTA, 'Fim', null, LISTA + '\n- novo\n'],
  ['dentro de seção recolhível', DOBRA, 'Dentro', 'ul', null],
  ['fora da seção recolhível', DOBRA, 'Fim', 'ol', DOBRA.replace('Fim', '1. Fim')],
];
CASOS.forEach((c, i) => fs.writeFileSync(path.join(D, 'c' + i + '.md'), c[1]));
module.exports = () => require('./driver.js')('listas', async t => {
  const { ex, w, type, key, foto, ok } = t, palavras = m => m.match(/[\p{L}]{2,}/gu).sort().join();
  await ex(d => { __app.abrir(d); }, D); await w(700);
  for (const [i, [nome, antes, onde, k, quero]] of CASOS.entries()) {
    const p = 'c' + i + '.md'; await ex(p => { __app.open(__app.state.docs.findIndex(d => d.p === p)); }, p); await w(300);
    await ex(onde => { const v = __app.viz, W = document.createTreeWalker(v, 4); let n; while ((n = W.nextNode()) && n.nodeValue.trim() !== onde); v.focus(); getSelection().collapse(n, n.nodeValue.length); __app.sync(); }, onde);
    if (k) await ex(k => { __app.fmtViz(k); }, k); else { await key('Enter'); await type('- novo'); }
    const cur = await ex(() => { const s = getSelection(), n = s.anchorNode; return n && n.nodeType === 3 ? n.nodeValue.slice(0, s.anchorOffset).trim() : null; }); ok(nome + ': cursor no mesmo lugar', cur === (k ? onde : 'novo'), cur);
    await w(1100); const m = rd(p), tela = await ex(() => [!!document.querySelector('.doc'), __app.viz.isConnected, __app.viz.textContent.length]);
    ok(nome, tela[0] && tela[1] && palavras(m) === palavras(k ? antes : antes + ' novo') && (!quero || m === quero), [tela, m]); if (i === 0) await foto('1');
  }
});
if (require.main === module) module.exports().then(r => process.exit(r ? 1 : 0));
