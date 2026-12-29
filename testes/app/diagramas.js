// O diagrama expandido: abre só para ver, muda depois do botão Editar, e o que o app mede bate com o que está na tela.
const fs = require('fs'), os = require('os'), path = require('path');
const D = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'lauda-'))), rd = () => fs.readFileSync(path.join(D, 'index.md'), 'utf8');
const TIPOS = {
  fluxograma: 'flowchart LR\n  A[Pedido] --> B{Aprovado?}\n  B -->|sim| C[Enviar]\n  subgraph G[Depósito]\n    C --> E[Separar]\n  end\n  click A "Outro.md" "Abre o pedido"',
  estados: 'stateDiagram-v2\n  direction LR\n  [*] --> Rascunho\n  Rascunho --> Revisao: enviar\n  Revisao --> Rascunho: corrigir\n  Revisao --> Publicado: aprovar\n  Publicado --> [*]',
  classes: 'classDiagram\n  class Conta {\n    +saldo\n    +sacar()\n  }\n  class Cliente {\n    +nome\n  }\n  Cliente --> Conta: tem',
  entidades: 'erDiagram\n  CLIENTE ||--o{ PEDIDO : faz\n  CLIENTE {\n    int id\n    string nome\n  }\n  PEDIDO {\n    int id\n  }',
  sequência: 'sequenceDiagram\n  participant A as Ana\n  participant B as Banco\n  A->>B: pede\n  B-->>A: responde',
  ideias: 'mindmap\n  root((Lauda))\n    Escrever\n      Atalhos\n    Desenhar',
  gráfico: 'pie title Tempo\n  "Ler" : 60\n  "Escrever" : 40',
};
const O = '# Desenhos\n\n' + Object.values(TIPOS).map(c => '```mermaid\n' + c + '\n```\n').join('\n');
module.exports = () => require('./driver.js')('diagramas', async t => {
  const { ex, w, ptr, at, dn, up, click, type, key, foto, ok } = t;
  // onde estão a área, os objetos e o contorno do que está em destaque, como a pessoa vê
  const ve = () => ex(() => {
    const r = e => { const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, l: b.width, a: b.height }; }, cv = document.querySelector('.cv');
    return { cv: r(cv), objetos: __dg.objetos().map(([id, e]) => ({ id, ...r(e) })), destaque: [...cv.children].filter(e => e.nodeName === 'DIV' && e.style.boxShadow).map(r) };
  });
  const tem = q => ex(q => !!document.querySelector(q), q), botao = n => ex(n => [...document.querySelectorAll('.app button')].some(b => b.getClientRects().length && b.textContent.trim() === n), n);
  const aperta = async n => { const p = await ex(n => { const b = [...document.querySelectorAll('.app button')].find(b => b.getClientRects().length && b.textContent.trim() === n); if (!b) return null; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, n); if (!p) throw new Error('sem o botão ' + n); await ptr([at(...p), dn, up]); await w(500); };
  const perto = (a, b, d) => Math.abs(a - b) <= d;
  fs.writeFileSync(path.join(D, 'index.md'), O); fs.writeFileSync(path.join(D, 'Outro.md'), '# Outro\n'); await ex(d => { __app.abrir(d); }, D); await w(2500);

  // só ver
  await ex(() => { __app.viz.querySelectorAll('.mm')[1].scrollIntoView({ block: 'center' }); }); await w(300); const fig = await ex(() => { const r = __app.viz.querySelectorAll('.mm')[1].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await ptr([at(...fig), dn, up]); await w(1500); let v = await ve();
  ok('clicar no desenho o expande só para ver', v.objetos.length === 5 && await botao('Editar') && !await botao('Concluir') && !await tem('[data-paleta]') && !await tem('.cv [aria-label^="Posição dos objetos"]'), v); await foto('ver');
  const rasc = v.objetos.find(o => o.id === 'Rascunho'); await ptr([at(rasc.x, rasc.y), dn, at(rasc.x + 30, rasc.y + 20, 100), at(rasc.x + 90, rasc.y + 60, 200), up]); await w(400); let d = await ve();
  ok('arrastar em cima de um objeto leva a tela', d.objetos.every((o, i) => perto(o.x - v.objetos[i].x, 90, 3) && perto(o.y - v.objetos[i].y, 60, 3)), [v, d]);
  await click('.cv button[aria-label="Aumentar zoom"]'); let z = await ve(); ok('aproxima', z.objetos[1].l > d.objetos[1].l * 1.2, [d, z]);
  const o1 = z.objetos.find(o => o.id === 'Rascunho'); await ptr([at(o1.x, o1.y), dn, up, dn, up]); await w(400); await key('Back'); await key('Ctrl', 'z'); ok('clicar, apagar e desfazer não escolhem nem mudam nada', !(await ve()).destaque.length && !await tem('.cv textarea'), await ve());
  await click('header button[aria-label="Mostrar código"]'); const cod = await ex(() => { const a = document.querySelector('aside textarea'); a.focus(); a.setSelectionRange(0, 0); return [a.value, a.readOnly]; }); await type('x'); ok('mostra o código sem deixar mudar', cod[0] === TIPOS.estados && cod[1] && (await ex(() => __dg.src)) === TIPOS.estados, cod); await foto('ver-codigo');
  await click('header button[aria-label="Ocultar código"]'); await ptr([at(v.cv.x, v.cv.y + v.cv.a / 2 - 90), dn, up]); await key('Esc'); ok('Esc volta ao documento', !await tem('.cv')); await w(900); ok('ver não mexe no arquivo', rd() === O, rd());

  // a dica e o link
  await ex(() => { __app.verDg(0); }); await w(1500); v = await ve(); const ped = v.objetos.find(o => o.id === 'A'); await ptr([at(ped.x - 4, ped.y), at(ped.x, ped.y, 100)]); await w(300); ok('a dica do objeto aparece', /Abre o pedido/.test(await ex(() => document.querySelector('.dgtip')?.textContent ?? '')));
  await ptr([at(ped.x, ped.y), dn, at(ped.x + 40, ped.y + 10, 150), up]); await w(300); ok('arrastar pelo objeto com link não o abre', await tem('.cv') && !await tem('.dgtip'), await ex(() => [location.href, window.__app?.path(), !!document.querySelector('.dgtip')])); ok('o link do desenho não tira o app da tela', await ex(() => { const a = document.querySelector('.cv svg a'); return !!a && !a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); })); v = await ve(); const p2 = v.objetos.find(o => o.id === 'A');
  await ptr([at(p2.x, p2.y), dn, up]); await w(700); ok('clicar no objeto com link abre o documento', !await tem('.cv') && (await ex(() => __app.path())) === 'Outro.md', await ex(() => __app.path())); await ex(() => { __app.open(__app.state.docs.findIndex(d => d.p === 'index.md')); }); await w(1500);

  // editar: em cada tipo, o contorno do que foi escolhido fica em volta do objeto, também com o desenho ampliado
  const nomes = Object.keys(TIPOS);
  for (const nome of nomes.slice(0, 6)) {
    await ex(i => { __app.verDg(i); }, nomes.indexOf(nome)); await w(1200); await aperta('Editar'); await click('.cv button[aria-label="Diminuir zoom"]'); v = await ve(); const ruins = [];
    for (const o of v.objetos.slice(0, 3)) { await ptr([at(o.x, o.y), dn, up]); await w(150); await ptr([at(v.cv.x + v.cv.l / 2 - 8, v.cv.y - v.cv.a / 2 + 8)]); await w(150); const n = await ve(), a = n.objetos.find(x => x.id === o.id), c = n.destaque[0]; if (n.destaque.length !== 1 || !perto(a.x, c.x, 3) || !perto(a.y, c.y, 3) || !perto(a.l, c.l, 16) || !perto(a.a, c.a, 16)) ruins.push([a, n.destaque]); }
    ok(nome + ': Editar libera a edição, e o contorno fica no objeto', v.objetos.length > 1 && await botao('Concluir') && await tem('[data-paleta]') && !ruins.length, ruins); await foto('editar-' + nome);
    if (nome === 'fluxograma' || nome === 'estados') {
      const antes = await ve(), m = antes.objetos.find(o => o.id === 'B' || o.id === 'Rascunho'); await ptr([at(m.x, m.y), dn, at(m.x + 10, m.y + 20, 100), at(m.x + 20, m.y + 60, 200), up]); await w(1200); const depois = await ve(), fora = antes.objetos.filter(o => { const n = depois.objetos.find(x => x.id === o.id), [x, y] = o.id === m.id ? [20, 60] : [0, 0]; return !perto(n.x - o.x, x, 4) || !perto(n.y - o.y, y, 4) || !perto(n.l, o.l, 2); });
      ok(nome + ': arrastar move o objeto e deixa os outros no lugar', !fora.length, [antes.objetos, depois.objetos]); await foto('mover-' + nome); await w(500); ok(nome + ': a posição vai para o arquivo', /%% layout /.test(rd()), rd()); await key('Ctrl', 'z'); await w(700);
    }
    await aperta('Concluir');
  }
  await ex(i => { __app.verDg(i); }, 6); await w(1200); ok('tipo que muda só pelo código também abre só para ver', await botao('Editar') && !await tem('aside textarea')); await aperta('Editar');
  ok('ao editar, o código aparece liberado', await ex(() => document.querySelector('aside textarea')?.readOnly === false)); await foto('editar-codigo'); await aperta('Concluir'); await w(900); ok('no fim, o arquivo voltou ao que era', rd() === O, rd());

  // um diagrama novo já nasce para editar
  await ex(() => { const v = __app.viz; v.focus(); getSelection().collapse(v.querySelector('h1').firstChild, 3); __app.sync(); }); await click('[role=toolbar] button[aria-label^="Diagrama"]'); await foto('novo'); await click('.pop[role=dialog] button'); await w(1500); ok('um diagrama novo já abre para editar', await botao('Concluir') && await tem('[data-paleta]')); await aperta('Concluir');
});
if (require.main === module) module.exports().then(r => process.exit(r ? 1 : 0));
