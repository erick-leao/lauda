// Renomear, mover e apagar pela lista, em uma pasta de verdade: o disco muda, os links acompanham e nada passa por cima de nada.
const fs = require('fs'), os = require('os'), path = require('path'), ate = require('./ate.js');
const D = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'lauda-'))), rd = p => fs.readFileSync(path.join(D, p), 'utf8'), tem = p => fs.existsSync(path.join(D, p));
const grava = (p, m) => { fs.mkdirSync(path.dirname(path.join(D, p)), { recursive: true }); fs.writeFileSync(path.join(D, p), m); };
grava('index.md', '# Começo\r\n\r\nVeja [o plano](Viagens/Plano.md), [[Plano|de novo]] e [a mala](Viagens/Plano/Mala.md).\r\n');
grava('Viagens/Plano.md', '# Plano\n\n![x](imagens/%C3%ADcone.png)\n\n[Começo](../index.md)\n\n' + 'Linha.\n\n'.repeat(60)); grava('Viagens/Plano/Mala.md', '# Mala\n\n[Plano](../Plano.md)\n');
grava('Viagens/Outro.md', '# Outro\n'); grava('Notas/a.md', '# a\n'); grava('Notas/dados.csv', '1;2'); grava('Notas/b.md', '# b\n'); fs.mkdirSync(path.join(D, 'Viagens/imagens')); fs.copyFileSync(path.join(__dirname, '../../src-tauri/icons/icon.png'), path.join(D, 'Viagens/imagens/ícone.png'));
module.exports = () => require('./driver.js')('organizar', async t => {
  const { ex, w, ptr, at, dn, up, click, type, key, foto, ok } = t;
  const st = () => ex(() => ({ cur: __app.path(), docs: __app.state.docs.map(d => d.p).join('|'), note: __app.state.note, dirs: __app.state.dirs, aviso: document.querySelector('[role=status].glass.absolute')?.innerText ?? '' }));
  const linha = async (n, q = '') => { await ex((n, q) => { document.querySelectorAll('[data-alvo]').forEach(e => e.removeAttribute('data-alvo')); const r = [...document.querySelectorAll('nav .rw')].find(r => r.querySelector('.nm').textContent.trim() === n); if (!r) throw new Error('sem a linha ' + n); (q ? r.querySelector(q) : r).dataset.alvo = 1; }, n, q); return '[data-alvo]'; };
  const meio = async (n, q) => { const s = await linha(n, q); return ex(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, s); };
  const botao = async n => { const p = await ex(n => { const b = [...document.querySelectorAll('.app button')].filter(b => b.getClientRects().length && b.textContent.trim().startsWith(n)).pop(); if (!b) throw new Error('sem o botão ' + n); const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, n); await ptr([at(...p), dn, up]); await w(400); };
  const menu = async (n, escolha) => { const [x, y] = await meio(n); await ptr([at(x, y, 60)]); await w(150); await click(await linha(n, '.mn')); await botao(escolha); };
  const arrasta = async (n, ate, antes) => { const [x, y] = await meio(n, '.nm'), [x2, y2] = await meio(ate); await ptr([at(x, y), dn, at(x + 4, y + 12, 80), at(x2, y2, 200), at(x2 + 3, y2, 60)]); await w(150); if (antes) await antes(); await ptr([up]); await w(700); };
  await ex(d => { __app.setState({ side: true }); __app.abrir(d); }, D); await w(900);

  // renomear o documento aberto, com a pasta dele, sem perder a altura da leitura
  await click(await linha('Plano', '.nm')); await w(600); await ex(() => { __app.vb.scrollTop = 420; }); await w(200);
  await menu('Plano', 'Renomear'); await foto('1'); const campo = await ex(() => { const a = document.activeElement; return [a.value, a.selectionEnd - a.selectionStart]; }); ok('o nome vira um campo, já escolhido', campo[0] === 'Plano' && campo[1] === 5, campo);
  await type('Roteiro: a/b'); await key('Enter'); await w(900); let s = await st();
  ok('muda o arquivo e a pasta com o nome dele', tem('Viagens/Roteiro a b.md') && tem('Viagens/Roteiro a b/Mala.md') && !tem('Viagens/Plano.md') && !tem('Viagens/Plano'), fs.readdirSync(D + '/Viagens'));
  ok('o documento continua aberto, na mesma altura', s.cur === 'Viagens/Roteiro a b.md' && Math.abs(await ex(() => __app.vb.scrollTop) - 420) < 3, [s, await ex(() => __app.vb.scrollTop)]);
  ok('os links acompanham, e o resto do arquivo não muda', rd('index.md') === '# Começo\r\n\r\nVeja [o plano](Viagens/Roteiro%20a%20b.md), [[Roteiro a b|de novo]] e [a mala](Viagens/Roteiro%20a%20b/Mala.md).\r\n' && rd('Viagens/Roteiro a b/Mala.md') === '# Mala\n\n[Plano](../Roteiro%20a%20b.md)\n', rd('index.md'));
  ok('avisa quantos links acertou', /Links acertados em 2 documentos/.test(s.aviso), s.aviso); await foto('2');

  // arrastar para outra pasta, e desfazer
  const antes = rd('index.md'); await arrasta('Roteiro a b', 'Notas', () => foto('3')); s = await st();
  ok('arrastar leva para a pasta', tem('Notas/Roteiro a b.md') && tem('Notas/Roteiro a b/Mala.md') && s.cur === 'Notas/Roteiro a b.md', s);
  ok('a imagem que ficou continua a aparecer', await ate(async () => /\.\.\/Viagens\/imagens\/%C3%ADcone\.png/.test(rd('Notas/Roteiro a b.md')) && await ex(() => __app.viz.querySelector('img')?.naturalWidth) === 512), [rd('Notas/Roteiro a b.md').slice(0, 90), await ex(() => __app.viz.querySelector('img')?.naturalWidth)]); await foto('4');
  await botao('Desfazer'); await w(900); ok('Desfazer põe tudo de volta', tem('Viagens/Roteiro a b/Mala.md') && !tem('Notas/Roteiro a b.md') && rd('index.md') === antes && /\]\(imagens\//.test(rd('Viagens/Roteiro a b.md')), [rd('index.md'), fs.readdirSync(D + '/Notas')]);
  s = await st(); await click(await linha('Outro', '.nm')); await w(300); ok('depois de arrastar, clicar ainda abre', (await st()).cur === 'Viagens/Outro.md', s);

  // mover pelo menu, para dentro de um documento, e a recusa de um nome repetido
  await menu('Outro', 'Mover para…'); await type('mala'); await w(200); await foto('5'); await key('Enter'); await w(900); s = await st(); ok('mover para dentro de um documento', tem('Viagens/Roteiro a b/Mala/Outro.md') && s.cur === 'Viagens/Roteiro a b/Mala/Outro.md', s);
  await menu('b', 'Renomear'); await type('A'); await key('Enter'); await w(600); s = await st(); ok('um nome que já existe é recusado', /Já existe/.test(s.note) && rd('Notas/a.md') === '# a\n' && rd('Notas/b.md') === '# b\n', s);
  await menu('b', 'Renomear'); await type('nada'); await key('Esc'); await w(300); ok('Esc deixa o nome como estava', tem('Notas/b.md') && !tem('Notas/nada.md'));
  await menu('b', 'Renomear'); await type('B'); await key('Enter'); await w(600); ok('trocar só as maiúsculas', fs.readdirSync(D + '/Notas').includes('B.md'), fs.readdirSync(D + '/Notas'));

  // escrever e já renomear: o texto novo vai no arquivo novo
  await click(await linha('a', '.nm')); await w(400); await ex(() => { __app.put(__app.state.cur, '# a\n\nescrito agora\n'); }); await key('F2'); await type('c'); await key('Enter'); await w(1200); ok('o que se acabou de escrever vai junto', rd('Notas/c.md') === '# a\n\nescrito agora\n' && !tem('Notas/a.md') && !fs.readdirSync(D + '/Notas').some(n => /minha versão/.test(n)), fs.readdirSync(D + '/Notas'));

  // apagar
  await menu('Notas', 'Mover para a Lixeira'); const p = await ex(() => document.querySelector('[role=alertdialog]')?.innerText ?? ''); ok('antes de apagar, pergunta', /Lixeira\?/.test(p) && /2 documentos/.test(p) && tem('Notas/c.md'), p); await foto('6');
  await key('Esc'); await w(200); ok('Esc desiste', tem('Notas/c.md') && !await ex(() => !!document.querySelector('[role=alertdialog]'))); await menu('Notas', 'Mover para a Lixeira'); await botao('Mover para a Lixeira'); await w(1500); s = await st();
  ok('a pasta sai do disco e da lista', !tem('Notas') && !/Notas/.test(s.docs) && !s.dirs.includes('Notas'), [s, fs.readdirSync(D)]); ok('o documento que estava aberto dá lugar a outro', tem(s.cur), s);
  if (process.platform === 'linux') { const L = [process.env.XDG_DATA_HOME, t.dados].filter(Boolean).map(d => path.join(d, 'Trash/files/Notas/dados.csv')); ok('está na Lixeira, com tudo', L.some(f => fs.existsSync(f)), L); }
  await foto('7');
});
if (require.main === module) module.exports().then(r => process.exit(r ? 1 : 0));
