// A versão de navegador do começo ao fim: abre um ZIP, edita, baixa e confere o ZIP que saiu.
//   docker run -p 8080:8080 lauda     (ou: npm run montar && npx vite preview --port 8080)
//   npm run teste:navegador           LAUDA_URL troca o endereço; NAVEGADOR, o motor (chromium, firefox, webkit)
const fs = require('fs'), path = require('path');
const playwright = require('playwright');

const URL_DO_LAUDA = process.env.LAUDA_URL || 'http://localhost:8080/';
const MOTOR = process.env.NAVEGADOR || 'chromium';
const FOTOS = process.env.FOTOS || path.join(__dirname, '../app/fotos');
const ICONE = fs.readFileSync(path.join(__dirname, '../../src-tauri/icons/icon.png'));

const ANTES = {
  'Início.md': '# Início\n\nVeja [a lista](Notas/lista.md).\n',
  'Notas/lista.md': '# Lista\r\n\r\n* um\r\n* dois\r\n\r\nÚltimo parágrafo\r\n',
  'Notas/foto.md': '# Foto\n\n![x](imagens/%C3%ADcone%201.png)\n',
  'Notas/imagens/ícone 1.png': ICONE,
  'planilha.xlsx': Buffer.from([0x50, 0x4b, 0, 255, 254]),
  '.obsidian/app.json': '{}',
};

let falhas = 0;
function ok(nome, certo, visto) {
  if (!certo) falhas++;
  console.log(certo ? 'ok    ' : 'FALHA ', `${MOTOR}: ${nome}`, certo ? '' : JSON.stringify(visto ?? null).slice(0, 600));
}

(async () => {
  const zip = await import('@zip.js/zip.js');
  zip.configure({ useWebWorkers: false });
  async function monta(arquivos, pasta = '') {
    const saida = new zip.ZipWriter(new zip.Uint8ArrayWriter());
    for (const [nome, conteudo] of Object.entries(arquivos))
      await saida.add(pasta + nome, new zip.Uint8ArrayReader(new Uint8Array(Buffer.from(conteudo))));
    return Buffer.from(await saida.close());
  }
  async function desmonta(arquivo) {
    const entradas = await new zip.ZipReader(new zip.Uint8ArrayReader(new Uint8Array(fs.readFileSync(arquivo)))).getEntries();
    const nomes = {};
    for (const e of entradas) nomes[e.filename] = e.directory ? null : Buffer.from(await e.getData(new zip.Uint8ArrayWriter()));
    return nomes;
  }

  const navegador = await playwright[MOTOR].launch();
  const contexto = await navegador.newContext({ locale: 'pt-BR', viewport: { width: 1360, height: 860 }, acceptDownloads: true });
  // o nome que o Lauda pede para o arquivo baixado: o WebKit do Playwright troca o espaço por "_" ao salvar,
  // o que o WebKitGTK de verdade não faz, então o nome do arquivo no disco não serve para conferir
  await contexto.addInitScript(() => {
    const clica = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (this.download) window.__nomePedido = this.download;
      return clica.call(this);
    };
  });
  const pagina = await contexto.newPage();
  pagina.setDefaultTimeout(8000);
  const erros = [];
  pagina.on('pageerror', (e) => erros.push(e.message));
  pagina.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  const foto = (nome) => {
    fs.mkdirSync(FOTOS, { recursive: true });
    return pagina.screenshot({ path: path.join(FOTOS, `navegador-${MOTOR}-${nome}.png`) });
  };
  const botao = (nome, onde = pagina) => onde.getByRole('button', { name: nome, exact: true });
  const inicio = pagina.locator('.home');
  const texto = pagina.locator('.doc');
  const linhas = () => inicio.locator('.hi').allInnerTexts();
  async function abre(nome, conteudo) {
    const escolha = pagina.waitForEvent('filechooser');
    await botao('Abrir ZIP', inicio).click();
    await (await escolha).setFiles({ name: nome, mimeType: 'application/zip', buffer: conteudo });
  }
  async function baixa() {
    const chegada = pagina.waitForEvent('download');
    await botao('Baixar ZIP').click();
    const arquivo = await chegada;
    return { nome: await pagina.evaluate(() => window.__nomePedido), dentro: await desmonta(await arquivo.path()) };
  }
  const vaiParaInicio = () => botao('Tela inicial do Lauda').click();

  try {
    await pagina.goto(URL_DO_LAUDA);
    console.log(`${MOTOR} ${navegador.version()}, endereço seguro: ${await pagina.evaluate(() => isSecureContext)}`);
    await inicio.waitFor();
    ok('abre na tela inicial, com o exemplo', /exemplo/.test((await linhas()).join()), await linhas());
    ok('sem botões de janela', (await pagina.locator('.jans').count()) === 0);
    await foto('1-inicio');

    await abre('Meu projeto.zip', Buffer.from('isto não é um zip'));
    await inicio.locator('.erro').waitFor();
    ok('arquivo que não é ZIP é recusado', /não é um arquivo ZIP/.test(await inicio.locator('.erro').innerText()));

    await abre('Meu projeto.zip', await monta(ANTES, 'projeto-main/'));
    await inicio.waitFor({ state: 'hidden' });
    ok('abre no documento de início', /Veja a lista/.test(await texto.innerText()), await texto.innerText());
    ok('título da aba', (await pagina.title()) === 'Início · Lauda', await pagina.title());
    ok('nada por baixar ainda', await pagina.getByText('Nenhuma mudança por baixar.').isVisible());

    await texto.getByText('a lista').click();
    await texto.getByText('Último parágrafo').click();
    await pagina.keyboard.press('End');
    await pagina.keyboard.type(' novo');
    await pagina.getByText('Há mudanças por baixar.').waitFor();
    ok('editar avisa que falta baixar', true);
    await foto('2-editado');

    await botao('foto').click();
    await pagina.waitForFunction(() => document.querySelector('.doc img')?.naturalWidth === 512);
    ok('mostra a imagem que veio no ZIP', true);
    // a janela de impressão não aparece aqui: confere o que ela receberia
    await pagina.evaluate(() => {
      window.print = () => {
        const folha = document.querySelector('.paper');
        window.__folha = [document.title, folha.querySelector('h1').innerText, folha.querySelector('img').naturalWidth, getComputedStyle(folha).backgroundColor].join();
        setTimeout(() => dispatchEvent(new Event('afterprint')), 50);
      };
    });
    await botao('Imprimir ou salvar em PDF').click();
    await pagina.waitForFunction(() => window.__folha && !document.querySelector('.paper'));
    const folha = await pagina.evaluate(() => window.__folha);
    ok('imprime só o documento, com a imagem', folha === 'foto,Foto,512,rgb(255, 255, 255)', folha);
    ok('depois de imprimir, a aba volta ao título', (await pagina.title()) === 'foto · Lauda', await pagina.title());
    await pagina.evaluate(() => {
      const tela = document.createElement('canvas');
      tela.width = tela.height = 9;
      return new Promise((pronto) => tela.toBlob((conteudo) => {
        const dados = new DataTransfer();
        dados.items.add(new File([conteudo], 'colada.png', { type: 'image/png' }));
        const p = document.querySelector('.doc p');
        const { x, y } = p.getBoundingClientRect();
        p.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dados, clientX: x + 2, clientY: y + 2 }));
        pronto();
      }));
    });
    await pagina.waitForTimeout(1200);

    await pagina.reload();
    await pagina.waitForFunction(() => document.querySelectorAll('.doc img').length === 2);
    ok('recarregar volta ao mesmo documento', (await pagina.title()) === 'foto · Lauda' && (await inicio.count()) === 0, await pagina.title());

    const { nome, dentro } = await baixa();
    ok('o ZIP tem o nome de antes', nome === 'Meu projeto.zip', nome);
    const colada = 'projeto-main/Notas/imagens/colada.png';
    const esperado = [...Object.keys(ANTES).map((n) => 'projeto-main/' + n), colada].sort();
    ok('tudo volta, até o que o Lauda não mostra', Object.keys(dentro).sort().join() === esperado.join(), Object.keys(dentro));
    const igual = (n) => dentro['projeto-main/' + n]?.equals(Buffer.from(ANTES[n]));
    ok('o que não mudou volta igual', ['Início.md', 'Notas/imagens/ícone 1.png', 'planilha.xlsx', '.obsidian/app.json'].every(igual));
    const lista = dentro['projeto-main/Notas/lista.md']?.toString();
    ok('muda só o que foi editado', lista === ANTES['Notas/lista.md'].replace('parágrafo', 'parágrafo novo'), lista);
    ok('a imagem nova vai junto', dentro[colada]?.length > 50 && /imagens\/colada\.png/.test(dentro['projeto-main/Notas/foto.md']));
    await pagina.getByText('Nenhuma mudança por baixar.').waitFor();
    ok('depois de baixar, nada falta', true);

    // renomear, mover e apagar pela lista
    const linha = (nome) => pagina.locator('nav .rw', { has: pagina.locator('.nm', { hasText: new RegExp(`^\\s*${nome}\\s*$`) }) });
    const menu = async (nome, escolha) => {
      await linha(nome).click({ button: 'right' });
      await pagina.getByRole('menuitem', { name: escolha }).click();
    };
    await menu('lista', /Renomear/);
    await pagina.keyboard.type('Compras');
    await pagina.keyboard.press('Enter');
    await linha('Compras').waitFor();
    await linha('foto').hover();
    await pagina.mouse.down();
    const { x, y } = await linha('Início').boundingBox();
    await pagina.mouse.move(x + 60, y + 30, { steps: 4 });
    await pagina.mouse.move(x + 60, y + 12, { steps: 4 });
    await foto('3-arrastar');
    await pagina.mouse.up();
    await pagina.getByText('“foto” agora está em “Início”').waitFor();
    await pagina.waitForFunction(() => [...document.querySelectorAll('.doc img')].filter((i) => i.naturalWidth).length === 2);
    ok('a imagem aparece no lugar novo do documento', true);
    const mudado = (await baixa()).dentro;
    ok('o ZIP sai com os nomes e lugares novos', 'projeto-main/Notas/Compras.md' in mudado && 'projeto-main/Início/foto.md' in mudado && !('projeto-main/Notas/lista.md' in mudado), Object.keys(mudado));
    ok('os links acompanham', /\[a lista\]\(Notas\/Compras\.md\)/.test(mudado['projeto-main/Início.md']) && /\.\.\/Notas\/imagens\/colada\.png/.test(mudado['projeto-main/Início/foto.md']), mudado['projeto-main/Início.md'].toString());
    await menu('Compras', /Apagar/);
    await pagina.getByRole('alertdialog').getByRole('button', { name: 'Apagar' }).click();
    await linha('Compras').waitFor({ state: 'detached' });
    const apagado = (await baixa()).dentro;
    ok('o que foi apagado não vai no ZIP, e a pasta fica', !('projeto-main/Notas/Compras.md' in apagado) && 'projeto-main/planilha.xlsx' in apagado, Object.keys(apagado));

    await vaiParaInicio();
    ok('fica na lista do navegador', /^Meu projeto\n+2 documentos$/.test((await linhas()).join()), await linhas());
    await botao('Novo documento', inicio).click();
    await pagina.keyboard.type('Ideia');
    await pagina.keyboard.press('Enter');
    await pagina.getByText('Há mudanças por baixar.').waitFor();
    await vaiParaInicio();
    ok('a lista diz o que falta baixar', /3 documentos, com mudanças/.test((await linhas()).join()), await linhas());
    await foto('4-lista');

    await abre('Meu projeto (1).zip', await monta({ 'a.md': '# Outro\n' }));
    await inicio.waitFor({ state: 'hidden' });
    ok('o que tem mudanças nunca é trocado', await pagina.locator('nav strong', { hasText: 'Meu projeto 2' }).isVisible());

    await vaiParaInicio();
    await inicio.locator('.hi').nth(1).hover();
    await botao('Apagar “Meu projeto” deste navegador', inicio).click();
    ok('apagar pergunta antes', /se perdem/.test(await inicio.getByRole('alertdialog').innerText()));
    await foto('5-apagar');
    await botao('Apagar', inicio).click();
    await pagina.waitForFunction(() => document.querySelectorAll('.home .hi').length === 1);
    ok('apaga só o escolhido', /^Meu projeto 2/.test((await linhas()).join()), await linhas());

    await inicio.getByLabel('Idioma').selectOption('en');
    await botao('Open ZIP', inicio).waitFor();
    ok('troca de idioma', true);
    ok('sem erros na página', erros.length === 0, erros);
  } catch (e) {
    const aviso = await inicio.locator('.erro').innerText({ timeout: 500 }).catch(() => '');
    ok('chegar ao fim', false, [aviso, erros, e.stack]);
    await foto('erro').catch(() => {});
  } finally {
    await navegador.close();
  }
  console.log(`${MOTOR}: ${falhas} falhas`);
  process.exit(falhas ? 1 : 0);
})();
