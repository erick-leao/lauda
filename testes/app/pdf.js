// Exportar para PDF, com o motor de verdade de cada sistema: o arquivo sai certo e o app continua como estava.
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib');
const T = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'lauda-'))), D = path.join(T, 'Caderno'), S = path.join(T, 'Saída'), FOTOS = process.env.FOTOS || path.join(__dirname, 'fotos');
fs.mkdirSync(D + '/imagens', { recursive: true }); fs.mkdirSync(S);
fs.copyFileSync(path.join(__dirname, '../../src-tauri/icons/icon.png'), D + '/imagens/ícone 1.png');
const linhas = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1)).join('\n');
const TEXTO = `# Relatório

Um parágrafo de abertura, com um [site](https://example.com/fora), outro [documento](outro.md) e um [título](#depois-da-quebra).

${linhas(24, i => `Parágrafo ${i}, comprido o bastante para ocupar mais de uma linha no papel e empurrar o que vem depois para a página seguinte.\n`)}
## Diagrama

\`\`\`mermaid
flowchart LR
  A[Começo] -->|sim| B{Meio} --> C([Fim])
  click C "https://example.com/objeto"
\`\`\`

![Ícone](imagens/%C3%ADcone%201.png)

Uma fórmula, $a^2 + b^2 = c^2$, e uma nota[^1].

<div style="page-break-after: always"></div>

## Depois da quebra

| Um | Dois |
| --- | --- |
| 1 | 2 |

[^1]: A nota.
`;
fs.writeFileSync(D + '/Relatório.md', TEXTO); fs.writeFileSync(D + '/outro.md', '# Outro\n\nOutro texto, com um [link torto](#100%).\n\n<div style="page-break-after: always"></div>\n\nNa folha seguinte.\n');

/** o que dá para saber de um PDF sem uma biblioteca: abre o que está comprimido e procura as marcas do formato */
function olha(arquivo) {
  const b = fs.readFileSync(arquivo), cru = b.toString('latin1'); let tudo = cru;
  for (const m of cru.matchAll(/stream\r?\n/g)) { const i = m.index + m[0].length, f = cru.indexOf('endstream', i); if (f > 0) try { tudo += '\n' + zlib.inflateSync(b.subarray(i, f), { finishFlush: zlib.constants.Z_SYNC_FLUSH }).toString('latin1'); } catch (e) { } }
  const caixa = tudo.match(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/);
  return { inicio: cru.slice(0, 5), kb: Math.round(b.length / 1024), paginas: (tudo.match(/\/Type\s*\/Page\b(?!s)/g) || []).length, folha: caixa && [+caixa[3], +caixa[4]].map(Math.round), fontes: [...new Set([...tudo.matchAll(/\/FontName\s*\/(?:[A-Z]{6}\+)?([A-Za-z]+)/g)].map(m => m[1]))], links: [...new Set([...tudo.matchAll(/\/URI\s*\(([^)]*)\)/g)].map(m => m[1]))], fotos: (tudo.match(/\/Subtype\s*\/Image/g) || []).length };
}

module.exports = () => require('./driver.js')('pdf', async t => {
  const { ex, w, key, type, foto, ok } = t;
  const st = () => ex(() => ({ aviso: __app.state.note, pergunta: document.querySelector('[role=status]')?.innerText ?? '', folha: document.querySelectorAll('.paper').length, classe: document.documentElement.className }));
  const exporta = async destino => { await ex(d => { __app.pdf(d); }, destino); let s; for (let i = 0; i < 120; i++) { await w(250); s = await st(); if (!s.folha && !/Criando/.test(s.pergunta)) break; } return s; };
  const vai = p => ex(p => { __app.open(__app.state.docs.findIndex(d => d.p === p)); }, p);
  await ex(d => { __app.abrir(d); }, D); await w(700); await vai('Relatório.md'); await w(900);

  // no meio do texto, no tema escuro: exportar não pode mexer no que a pessoa está fazendo
  await ex(() => { __app.setState({ theme: 'dark' }); const v = __app.viz, p = v.querySelectorAll('p')[12]; v.focus(); getSelection().collapse(p.firstChild, 9); __app.vb.scrollTop = 300; }); await w(900);
  const onde = () => ex(() => [getSelection().anchorNode?.textContent.slice(0, 14), getSelection().anchorOffset, Math.round(__app.vb.scrollTop), document.activeElement === __app.viz, innerWidth, document.title]);
  const antes = await onde(), A = S + '/Relatório.pdf'; fs.writeFileSync(A, 'o de antes');
  let s = await exporta(A), p = fs.existsSync(A) ? olha(A) : {}; console.log('pdf:', JSON.stringify(p));
  ok('grava por cima do que a pessoa escolheu', p.inicio === '%PDF-', [s, p]);
  ok('avisa e oferece abrir', /PDF salvo: “Relatório\.pdf”/.test(s.pergunta) && /Abrir/.test(s.pergunta), s);
  ok('A4 ou Carta', ['595x842', '596x842', '612x792'].includes((p.folha || []).join('x')), p);
  ok('ocupa as páginas de que precisa', p.paginas === 4 || p.paginas === 5, p);
  ok('com as letras do Lauda', ['Inter', 'Newsreader'].every(f => p.fontes.some(x => x.startsWith(f))), p.fontes);
  ok('a imagem está lá, e o diagrama é desenho, não foto', p.fotos >= 1 && p.fotos <= 2, p.fotos);
  console.log('pdf: links', p.links.join(' ') || 'nenhum');
  ok('sem link para um arquivo que quem recebe não tem', !p.links.some(l => /outro|localhost|tauri/.test(l)), p.links);
  ok('nada sobra ao lado', fs.readdirSync(S).join() === 'Relatório.pdf', fs.readdirSync(S));
  const depois = await onde(); ok('cursor, rolagem e janela como estavam', JSON.stringify(antes) === JSON.stringify(depois), [antes, depois]);
  ok('a folha sai da página', !s.folha && !/on-paper/.test(s.classe), s); await foto('1');
  await type('!'); await w(1000); const M = fs.readFileSync(D + '/Relatório.md', 'utf8');
  ok('continua editando no mesmo lugar', M === TEXTO.replace('Parágrafo 12', 'Parágrafo! 12'), M.slice(0, 900));
  fs.mkdirSync(FOTOS, { recursive: true }); fs.copyFileSync(A, path.join(FOTOS, 'pdf-relatorio.pdf'));

  await exporta(S + '/Relatório'); ok('sem a extensão, não troca o que já existe', fs.readdirSync(S).sort().join() === 'Relatório 2.pdf,Relatório.pdf', fs.readdirSync(S));
  s = await exporta(T + '/não existe/x.pdf'); ok('um lugar que não dá para gravar avisa', /Não consegui salvar o PDF/.test(s.pergunta), s);
  await ex(() => { __app.setState({ mode: 'codigo', theme: 'light', note: null }); }); await vai('outro.md'); await w(400);
  s = await exporta(S + '/código.pdf'); p = fs.existsSync(S + '/código.pdf') ? olha(S + '/código.pdf') : {}; ok('do modo Código, sai igual, com a quebra de página', p.paginas === 2 && p.fontes.some(f => f.startsWith('Newsreader')), [s, p]);
  if (process.platform === 'darwin') { // DIAGNÓSTICO, sai antes de juntar
    const { rq } = t.canal, T0 = Date.now(), diz = async m => { const j = await rq({ faz: 'janela' }); console.log('diag', Date.now() - T0, m, JSON.stringify([j.chave, j.ativo, j.foco, j.folha]), JSON.stringify(await ex(() => window.__k.splice(0))), await ex(() => [document.hasFocus(), document.activeElement?.className?.slice?.(0, 20)].join())); };
    await ex(() => { window.__k = []; const z = performance.now(); addEventListener('keydown', e => { __k.push([e.key, e.metaKey, e.isTrusted, e.defaultPrevented, Math.round(performance.now() - z)]); }); });
    await diz('depois do quarto'); await ex(() => { __app.setState({ home: true }); }); await w(300);
    for (const k of [['Ctrl', 'p'], ['x'], ['Ctrl', 'p'], ['Ctrl', 'k'], ['Esc']]) { await key(...k); await diz('início ' + k); await w(600); await diz('início +600 ' + k); }
    await rq({ faz: 'frente' }); await w(300); await key('Ctrl', 'p'); await diz('início, trazido para a frente');
    await ex(() => { __app.setState({ home: false, mode: 'visual' }); window.__n = 0; window.__guarda = __app.pedePdf(() => { window.__n++; }); }); await w(600); await diz('documento');
    await key('Ctrl', 'p'); await diz('documento p'); await w(600); await diz('documento p +600'); await click('.doc p'); await key('Ctrl', 'p'); await diz('documento clicado p'); console.log('diag pedidos', await ex(() => window.__n));
    await exporta(S + '/quinto.pdf'); for (let i = 0; i < 10; i++) { await c1(); } async function c1() { await key('x'); await diz('depois do quinto x'); }
  }
  await ex(() => { __app.setState({ home: true }); window.__p = 0; addEventListener('keydown', e => { if (e.key === 'p') window.__p = e.defaultPrevented ? 1 : 2; }); }); await w(300);
  // no Mac, o menu pega o ⌘P antes da página; nos outros, a página pega e impede a impressão do motor
  await key('Ctrl', 'p'); ok('na tela inicial, o atalho não imprime o app', await ex(() => window.__p) === (process.platform === 'darwin' ? 0 : 1), await ex(() => window.__p));
  await ex(() => { __app.setState({ home: false }); window.__n = 0; __app.pedePdf(() => { window.__n++; }); }); await w(300); await key('Ctrl', 'p'); await w(500);
  ok('com um documento aberto, o atalho pede o PDF uma vez só', await ex(() => window.__n) === 1, await ex(() => window.__n));
});
if (require.main === module) module.exports().then(r => process.exit(r ? 1 : 0));
