// Tira as fotos do README com o app de verdade, no Linux: node ferramentas/fotos.js en|pt
// Precisa de xvfb, webkit2gtk-driver, imagemagick e do programa montado (LAUDA aponta para outro lugar).
const fs = require('fs'), os = require('os'), path = require('path'), { spawn, execFileSync } = require('child_process');
const L = process.argv[2] === 'pt' ? 'pt' : 'en', RAIZ = path.join(__dirname, '..'), BASE = fs.mkdtempSync(path.join(os.tmpdir(), 'fotos-'));
const T = L === 'en'
  ? { nome: 'Notebook', viagem: 'Trips/Trip to Lisbon.md', levar: 'Trips/What to pack.md', guia: 'Notes/Markdown guide.md', mais: 'Notes/More Markdown.md', fluxo: 'Notes/Order flow.md', antes: 'Before leaving', chuva: 'What if it rains?', bloco: 'Code block', texto: 'Text' }
  : { nome: 'Caderno', viagem: 'Viagens/Viagem a Lisboa.md', levar: 'Viagens/O que levar.md', guia: 'Notas/Guia de Markdown.md', mais: 'Notas/Mais do Markdown.md', fluxo: 'Notas/Exemplos de diagramas.md', antes: 'Antes de sair', chuva: 'E se chover?', bloco: 'Bloco de código', texto: 'Texto' };
const D = path.join(BASE, T.nome), grava = (p, m) => { p = path.join(D, p); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, m); };
if (L === 'en') fs.cpSync(path.join(__dirname, 'caderno-en'), D, { recursive: true });
else { // o caderno em português é o exemplo que vem no app
  const docs = new Function('MAC', 'TC', fs.readFileSync(path.join(RAIZ, 'interface/js/exemplo.js'), 'utf8') + '\nreturn DOCS')(false, k => 'Ctrl ' + k);
  docs.forEach(d => grava(d.p, d.m)); grava('Viagens/imagens/eletrico-28.svg', fs.readFileSync(path.join(RAIZ, 'interface/exemplo.svg')));
}
process.env.FOTOS = process.env.FOTOS || path.join(BASE, 'fotos'); process.env.GDK_SCALE = '2';
const CORTE = { imagem: 192, tabela: 114 }; // onde começa, na altura da janela, o recorte das fotos só do texto
(async () => {
  const tela = process.env.DISPLAY = ':' + (300 + Math.floor(Math.random() * 90)), xv = spawn('Xvfb', [tela, '-screen', '0', '2800x1800x24'], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1200));
  const ruim = await require('../testes/app/driver.js')(L, async t => {
    const { ex, w, hover, click, ptr, at, foto, ok } = t, est = s => ex(s => { __app.setState(s); }, s);
    const abre = async p => { await ex(p => { __app.open(__app.state.docs.findIndex(d => d.p === p)); }, p); await w(900); };
    const parte = async (txt, f) => { // rola até o título e recorta a partir dele
      const topo = () => ex(txt => [...document.querySelectorAll('.doc h2')].find(x => x.textContent.trim() === txt).getBoundingClientRect().top, txt);
      const y = await topo(); await ex(d => { __app.vb.scrollTop += d; }, y - 120); await w(500); CORTE[f] = Math.min(340, Math.round(await topo()) - 38); await foto(f);
    };
    await est({ theme: 'light' }); await ex(d => { __app.abrir(d); }, D); await w(1500); console.log(JSON.stringify(await ex(() => [innerWidth, innerHeight, devicePixelRatio])));
    await abre(T.viagem); await foto('geral'); await est({ theme: 'dark' }); await w(1200); await foto('escuro'); await est({ theme: 'light', side: false, out: false }); await w(900); await foto('imagem');
    await parte(T.antes, 'tarefas'); await parte(T.chuva, 'desenho');
    await abre(T.levar); await hover('.doc tbody tr:nth-child(2) td:nth-child(2)'); await hover('.tc.gr.col'); await w(500); await foto('tabela');
    await abre(T.guia); await parte(T.bloco, 'codigo'); await est({ mode: 'dividido' }); await w(700); await ex(() => { __app.vb.scrollTop = 0; __app.cb.scrollTop = 0; }); await w(500); await foto('dividido'); await est({ mode: 'visual' });
    await abre(T.mais); await parte(T.texto, 'formulas'); await abre(T.fluxo); await ex(() => { __app.openDg(0); }); await w(7000); await foto('diagrama');
    ok('fotos em ' + process.env.FOTOS, true);
  });
  xv.kill(); if (ruim) process.exit(1);
  // recorta, arredonda e põe uma borda fina
  const S = path.join(RAIZ, 'docs', L); fs.mkdirSync(S, { recursive: true });
  for (const n of ['geral', 'escuro', 'dividido', 'diagrama', ...Object.keys(CORTE)]) {
    const c = CORTE[n] != null, W = c ? 1560 : 2720, H = c ? 900 : 1720, r = c ? 24 : 28, forma = `roundrectangle 1,1 ${W - 2},${H - 2} ${r},${r}`;
    execFileSync('convert', [path.join(process.env.FOTOS, L + '-' + n + '.png'), ...(c ? ['-crop', `${W}x${H}+580+${CORTE[n] * 2}`, '+repage'] : []), '-alpha', 'set',
      '(', '-size', W + 'x' + H, 'xc:none', '-fill', 'white', '-draw', forma, ')', '-compose', 'DstIn', '-composite', '-compose', 'Over', '-fill', 'none', '-stroke', n === 'escuro' ? '#ffffff2e' : '#00000026', '-strokewidth', '2', '-draw', forma, '-quality', '90', path.join(S, n + '.webp')]);
  }
  process.exit(0);
})();
