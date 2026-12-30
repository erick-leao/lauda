// O que vem de fora do texto: links, imagens, o disco, quebras de linha do Windows, o tema e fechar a aba.
const fs = require('fs'), path = require('path');
const abre = require('./driver');

const PLANO = '# Plano de voo\n\nUm parágrafo.\n\nVeja o [outro](outro.md), o [código](src/a.ts) e o [que falta](falta.md).\n\n![Desenho](imagens/ponto.png)\n\n## Segunda parte\n\nFim do texto.\n';
const SISTEMA = '# Sistema\n\n```mermaid\nC4Context\n  System(loja, "Loja")\n  System(banco, "Banco", $link="outro.md")\n  Rel(loja, banco, "Cobra")\n```\n';
const PONTO = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

module.exports = async () => {
  const v = await abre({ 'plano.md': PLANO, 'sistema.md': SISTEMA, 'outro.md': '# Outro\n\nVolta ao [plano](plano.md#segunda-parte).\n', 'windows.md': '# Com CRLF\r\n\r\nLinha um.\r\n\r\nLinha dois.\r\n', 'src/a.ts': 'export const a = 1\n', 'imagens/ponto.png': PONTO });
  const { janela, ate, confere, igual, tecla, escreve, aba, suja } = v;
  try {
    let f = await v.abreNoLauda('plano.md');
    await confere('a imagem da pasta aparece, e só o link sem destino é marcado', async () => {
      await ate('a imagem', () => f.evaluate(() => [...document.querySelectorAll('.doc img')].some(i => i.naturalWidth === 1)));
      await ate('os links', async () => (await f.evaluate(() => [...document.querySelectorAll('.doc a.no')].map(a => a.textContent).join())) === 'que falta');
    });
    await confere('o que muda no disco aparece no texto', async () => {
      v.grava('plano.md', PLANO.replace('Um parágrafo', 'Outro começo')); await f.locator('.doc p', { hasText: 'Outro começo' }).waitFor({ timeout: 10000 }); igual(await suja('plano.md'), false);
    });
    await confere('colar uma imagem guarda o arquivo na pasta', async () => {
      await v.noFim(f, 'Outro começo');
      await f.evaluate(ponto => { const d = new DataTransfer(); d.items.add(new File([Uint8Array.from(atob(ponto), c => c.charCodeAt(0))], 'colada.png', { type: 'image/png' })); document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }, PONTO.toString('base64'));
      await ate('a imagem na pasta', () => v.existe('imagens/colada.png')); await v.salva('plano.md'); igual(v.le('plano.md').includes('![colada](imagens/colada.png)'), true); igual(fs.readFileSync(path.join(v.pasta, 'imagens/colada.png')).equals(PONTO), true);
    });
    await confere('fechar logo depois de escrever pergunta antes de jogar fora', async () => {
      await v.noFim(f, 'Outro começo'); await escreve(' ultima'); await tecla('Control+w');
      const caixa = janela.locator('.monaco-dialog-box'); await caixa.waitFor(); await caixa.getByText('Save', { exact: true }).click(); await ate('fechar', async () => !(await aba('plano.md').count()));
      igual(v.le('plano.md').split('\n')[2], 'Outro começo. ultima');
    });

    await confere('um arquivo com quebras de linha do Windows continua com elas', async () => {
      f = await v.abreNoLauda('windows.md'); await v.noFim(f, 'Linha um'); await escreve(' E mais.'); await tecla('Enter'); await escreve('Nova.'); await v.salva('windows.md');
      igual(v.le('windows.md'), '# Com CRLF\r\n\r\nLinha um. E mais.\r\n\r\nNova.\r\n\r\nLinha dois.\r\n');
    });

    await confere('renomear pela lista do VS Code, com texto por salvar, leva o texto para o arquivo novo', async () => {
      await v.noFim(f, 'Linha dois'); await escreve(' Por salvar.');
      await janela.locator('.explorer-folders-view .monaco-list-row', { hasText: 'windows.md' }).first().click({ button: 'right' }); await janela.locator('.monaco-menu').waitFor(); await v.espera(500); /* o menu ignora um clique cedo demais */ await janela.locator('.monaco-menu').getByText('Rename...', { exact: true }).click();
      const nome = janela.locator('.explorer-folders-view input'); await nome.waitFor(); await nome.fill('novo.md'); await tecla('Enter'); await aba('novo.md').first().waitFor(); igual(await aba('windows.md').count(), 0);
      f = await v.lauda(); await f.locator('.doc p', { hasText: 'Linha dois. Por salvar.' }).waitFor(); await v.noFim(f, 'Linha dois'); await escreve(' E depois.'); await v.salva('novo.md');
      igual(v.existe('windows.md'), false); igual(v.le('novo.md'), '# Com CRLF\r\n\r\nLinha um. E mais.\r\n\r\nNova.\r\n\r\nLinha dois. Por salvar. E depois.\r\n');
    });

    await confere('um link abre o outro documento na aba dele, no título, e o "Citado em" sabe de onde se veio', async () => {
      f = await v.abreNoLauda('outro.md'); await f.locator('.doc a', { hasText: 'plano' }).click();
      f = await ate('o plano na tela', async () => { const x = await v.lauda(); return await x.locator('.doc h1', { hasText: 'Plano de voo' }).count() && x; });
      const botao = f.getByLabel('Show or hide outline'); if (!(await f.locator('aside').count())) await botao.click();
      await f.locator('aside', { hasText: 'Linked from' }).waitFor(); igual(await f.locator('aside button.on').textContent(), 'Segunda parte'); await v.foto('vscode-sumario');
    });
    await confere('um link para um arquivo de código abre no editor de texto', async () => {
      await f.locator('.doc a', { hasText: 'código' }).click(); await janela.locator('.monaco-editor .view-line', { hasText: 'export const a' }).first().waitFor();
    });
    await confere('um link sem destino oferece criar o documento, e ele abre', async () => {
      await aba('plano.md').first().click(); f = await v.lauda(); await f.locator('.doc a.no').click(); await f.getByText('Create document').click();
      await aba('falta.md').first().waitFor(); igual(v.le('falta.md'), '# falta\n');
    });

    await confere('acompanha o tema do VS Code', async () => {
      await aba('plano.md').first().click(); f = await v.lauda(); igual(await f.evaluate(() => document.querySelector('.app').dataset.theme), 'dark');
      const ajustes = path.join(v.base, 'dados/User/settings.json'); fs.writeFileSync(ajustes, JSON.stringify({ ...JSON.parse(fs.readFileSync(ajustes)), 'workbench.colorTheme': 'Default Light Modern' }));
      await ate('o tema claro', () => f.evaluate(() => document.querySelector('.app').dataset.theme === 'light')); await v.espera(500); await v.foto('vscode-claro');
    });
    await confere('troca de editor na mesma aba com texto por salvar, sem perguntar nada nem perder o fim', async () => {
      const antes = await janela.locator('.tab').count(), botao = nome => janela.locator(`.editor-actions [aria-label^="${nome}"]`).first();
      await v.noFim(f, 'Fim do texto'); await escreve(' Por salvar, com pressa.'); await botao('Open in the text editor').click();
      await janela.locator('.monaco-editor .view-line', { hasText: 'com pressa.' }).first().waitFor(); await v.espera(300); igual(await janela.locator('.tab').count(), antes); igual(await suja('plano.md'), true);
      await botao('Open in Lauda').click(); await (await v.lauda()).locator('.doc p', { hasText: 'com pressa.' }).waitFor(); igual(await janela.locator('.tab').count(), antes); igual(await suja('plano.md'), true);
    });
    await confere('um objeto do C4 ganha o próprio diagrama, no mesmo documento, e o link para outro abre a aba dele', async () => {
      const g = await v.abreNoLauda('sistema.md'), objeto = nome => g.locator('.cv .node', { hasText: nome }).first(), trilha = g.locator('nav[aria-label="Path to this diagram"]');
      await g.locator('.doc .mm').first().click(); await g.getByText('Edit', { exact: true }).first().click(); await v.espera(500); await objeto('Loja').click(); await g.locator('.cv [role=toolbar] button[aria-label="Link"]').click();
      await g.getByText('Create a detail diagram').click(); await trilha.getByText('Loja: containers').waitFor(); await v.foto('vscode-c4');
      await trilha.locator('button').first().click(); await objeto('Banco').waitFor(); await g.getByText('Done', { exact: true }).first().click(); await v.salva('sistema.md');
      const texto = v.le('sistema.md'); igual(texto.startsWith(SISTEMA.replace('"Loja")', '"Loja", $link="#loja-containers")')), true); igual(/\n## Loja: containers\n\n```mermaid\nC4Container\n[^]*```\n$/.test(texto), true);
      await g.locator('.doc .mm').first().click(); await v.espera(500); await objeto('Banco').click(); await ate('a aba do outro', () => aba('outro.md').first().getAttribute('class').then(c => /\bactive\b/.test(c)));
    });
  } catch (e) { console.log('  ✗ parou:', e.message); await v.foto('vscode-parou'); await v.fecha(); return v.ruins() + 1; }
  await v.fecha(); return v.ruins();
};
