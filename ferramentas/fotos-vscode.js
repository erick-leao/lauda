// Tira as fotos da extensão do VS Code: xvfb-run -s "-screen 0 2880x1920x24" node ferramentas/fotos-vscode.js en|pt
// Precisa do pacote montado (npm run montar:vscode && npm run pacote:vscode), do imagemagick e do VS Code (VSCODE).
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const L = process.argv[2] === 'pt' ? 'pt' : 'en', RAIZ = path.join(__dirname, '..'), CADERNO = path.join(RAIZ, 'src/assets/example', L);
const T = L === 'en'
  ? { nome: 'Notebook', pasta: 'Trips', nota: 'Trip to Lisbon.md', imagem: 'Trips/images/tram-28.svg', dividido: 'Split', editar: 'Edit' }
  : { nome: 'Caderno', pasta: 'Viagens', nota: 'Viagem a Lisboa.md', imagem: 'Viagens/imagens/eletrico-28.svg', dividido: 'Dividido', editar: 'Editar' };
const FOTOS = process.env.FOTOS = process.env.FOTOS || fs.mkdtempSync(path.join(os.tmpdir(), 'fotos-'));
const abre = require('../testes/vscode/driver.js');

(async () => {
  const arquivos = { [T.imagem]: fs.readFileSync(path.join(RAIZ, 'src/assets/example/tram-28.svg')) };
  for (const a of fs.readdirSync(CADERNO, { recursive: true })) if (a.endsWith('.md')) arquivos[a] = fs.readFileSync(path.join(CADERNO, a));
  const v = await abre(arquivos, {
    nome: T.nome, argumentos: ['--force-device-scale-factor=2'],
    ajustes: { 'lauda.language': L, 'workbench.editorAssociations': { '*.md': 'lauda.editor' }, 'workbench.colorTheme': 'Default Light Modern', 'workbench.secondarySideBar.defaultVisibility': 'hidden', 'breadcrumbs.enabled': false, 'window.commandCenter': false },
  });
  const nomes = ['vscode', 'vscode-diagrama'], foto = async n => { await v.janela.locator('.window-title').evaluateAll(l => l.forEach(e => { e.textContent = e.textContent.replace(' [Superuser]', ''); })); await v.janela.locator('.notifications-toasts').evaluateAll(l => l.forEach(e => { e.style.display = 'none'; })); await v.foto(`${L}-${n}`); }, item = nome => v.janela.locator('.explorer-folders-view .monaco-list-row', { hasText: nome }).first();
  try {
    await item(T.pasta).click(); await item(T.nota).click();
    const f = await v.lauda(); await f.locator('.doc .dg svg, .doc figure svg').first().waitFor();
    await f.getByText(T.dividido, { exact: true }).click(); await v.espera(1500); await foto('vscode');
    await f.locator('.doc figure svg').first().click(); await f.getByText(T.editar, { exact: true }).first().click(); await v.espera(2500); await foto('vscode-diagrama');
  } finally { await v.fecha(); }
  // arredonda e põe uma borda fina
  for (const n of nomes) {
    const de = path.join(FOTOS, `${L}-${n}.png`), [W, H] = execFileSync('identify', ['-format', '%w %h', de]).toString().split(' ').map(Number), forma = `roundrectangle 1,1 ${W - 2},${H - 2} 28,28`;
    execFileSync('convert', [de, '-alpha', 'set', '(', '-size', `${W}x${H}`, 'xc:none', '-fill', 'white', '-draw', forma, ')', '-compose', 'DstIn', '-composite', '-compose', 'Over', '-fill', 'none', '-stroke', '#00000026', '-strokewidth', '2', '-draw', forma, '-quality', '90', path.join(RAIZ, 'docs', L, n + '.webp')]);
  }
  console.log('fotos em docs/' + L); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
