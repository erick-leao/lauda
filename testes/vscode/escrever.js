// Escrever, desfazer, salvar e mudar um diagrama: o texto é do VS Code, e só muda no arquivo o que a pessoa mudou.
const abre = require('./driver');

const PLANO = `# Plano de voo

Um parágrafo com **negrito** e um [link](outro.md).

* item com asterisco
* outro item

\`\`\`mermaid
flowchart LR
  A[Começo] --> B{Decide}
  B --> C[Fim]
\`\`\`

## Segunda parte

Fim do texto.
`;

module.exports = async () => {
  const v = await abre({ 'plano.md': PLANO, 'outro.md': '# Outro\n' }), { janela, ate, confere, igual, tecla, escreve, suja } = v;
  try {
    const f = await v.abreNoLauda('plano.md'), texto = () => f.evaluate(() => document.querySelector('.doc').innerText.trim());
    await confere('troca o editor na mesma aba, sem mexer no arquivo', async () => {
      await f.locator('.doc .mm svg').first().waitFor(); await v.espera(600);
      igual(await janela.locator('.tab').count(), 1); igual(await suja('plano.md'), false); igual(v.le('plano.md'), PLANO);
    });
    await v.foto('vscode-visual');

    await confere('escrever marca a aba na hora e Ctrl+S logo em seguida salva tudo, só na linha mudada', async () => {
      await v.noFim(f, 'Fim do texto'); await escreve(' M'); await ate('a aba ficar marcada', () => suja('plano.md'), 400);
      await escreve('ais uma frase.'); await v.salva('plano.md');
      igual(v.le('plano.md'), PLANO.replace('Fim do texto.', 'Fim do texto. Mais uma frase.'));
    });
    await confere('Ctrl+Z desfaz pelo VS Code, com o cursor no lugar, e a aba volta a ficar limpa', async () => {
      const antes = v.le('plano.md');
      await escreve(' Apague isto'); await v.espera(700); await escreve(' e isto'); await tecla('Control+z');
      await ate('sair só a última parte', async () => /Apague isto$/.test(await texto()));
      for (let n = 0; n < 4 && await suja('plano.md'); n++) { await tecla('Control+z'); await v.espera(300); }
      igual(await suja('plano.md'), false); await escreve('!'); await v.salva('plano.md');
      igual(v.le('plano.md'), antes.replace('Mais uma frase.', 'Mais uma frase.!'));
    });
    await confere('Ctrl+Shift+Z refaz', async () => {
      await escreve('?'); await v.espera(700); await tecla('Control+z'); await ate('desfazer', async () => /frase\.!$/.test(await texto()));
      await tecla('Control+Shift+z'); await ate('refazer', async () => /frase\.!\?$/.test(await texto())); await tecla('Control+z'); await v.espera(200);
    });
    await confere('desfazer com o foco fora do texto também espera o que acabou de ser escrito', async () => {
      await v.espera(700); await escreve(' some'); await f.evaluate(() => document.activeElement.blur()); await tecla('Control+z');
      await ate('desfazer', async () => /frase\.!$/.test(await texto())); await v.espera(700); igual(/frase\.!$/.test(await texto()), true); await v.noFim(f, 'Fim do texto');
    });
    await confere('Ctrl+B é negrito e não esconde a barra lateral', async () => {
      await tecla('Control+b'); await escreve('forte'); await tecla('Control+b'); await v.salva('plano.md');
      igual(v.le('plano.md').split('\n').at(-2), 'Fim do texto. Mais uma frase.!**forte**'); igual(await janela.locator('.explorer-folders-view').isVisible(), true);
    });

    await confere('copiar e colar passam pelo VS Code e chegam ao texto', async () => {
      await f.locator('.doc strong', { hasText: 'negrito' }).dblclick(); await tecla('Control+c'); await v.espera(200); await v.noFim(f, 'Um parágrafo'); await escreve(' E '); await tecla('Control+v');
      await f.locator('.doc p', { hasText: 'link. E negrito' }).waitFor(); await v.salva('plano.md');
    });
    await confere('dois Laudas no mesmo documento mostram o mesmo texto', async () => {
      await tecla('Control+\\'); await ate('a segunda página', () => janela.locator('.tab', { hasText: 'plano.md' }).count().then(n => n === 2));
      const g = await ate('a página nova', async () => { for (const q of janela.frames().filter(q => /fake\.html/.test(q.url()) && q !== f)) if (await q.locator('.doc').count()) return q; });
      await g.locator('.doc h2').click(); await tecla('End'); await escreve(' e meia'); await f.locator('.doc h2', { hasText: 'Segunda parte e meia' }).waitFor(); await v.salva('plano.md'); await tecla('Control+w'); await ate('fechar a segunda', () => janela.locator('.tab', { hasText: 'plano.md' }).count().then(n => n === 1));
      igual(v.le('plano.md').includes('\n## Segunda parte e meia\n'), true);
    });

    await confere('as configurações abrem no meio da aba, sem o que é do VS Code, e valem na hora', async () => {
      const animado = () => f.evaluate(() => { const a = document.createElementNS('http://www.w3.org/2000/svg', 'path'); a.setAttribute('class', 'edge-animation-fast'); document.querySelector('.doc svg.dgv').append(a); const s = getComputedStyle(a).animationName; a.remove(); return s; });
      await f.getByRole('button', { name: 'Settings' }).click(); const j = f.getByRole('dialog', { name: 'Settings' }); await j.waitFor();
      igual((await j.locator('nav button').allInnerTexts()).join(), 'Appearance,Diagrams'); await v.foto('vscode-configuracoes'); await j.getByRole('button', { name: 'Diagrams' }).click();
      igual(await animado() !== 'none', true); await j.getByRole('switch').click(); igual(await animado(), 'none'); await j.getByRole('switch').click();
      await tecla('Escape'); await j.waitFor({ state: 'detached' }); igual(await suja('plano.md'), false); await v.noFim(f, 'Fim do texto');
    });

    await confere('no Dividido os dois ficam lado a lado, e o que se escreve no código aparece no texto', async () => {
      await f.getByText('Split', { exact: true }).first().click(); const campo = f.locator('.src textarea'); await campo.click();
      const [a, b] = [await campo.boundingBox(), await f.locator('.doc').boundingBox()]; igual(a.x + a.width <= b.x, true);
      await tecla('Control+End'); await escreve('\n### Do código'); await f.locator('.doc h3', { hasText: 'Do código' }).waitFor(); await v.foto('vscode-dividido');
      await v.salva('plano.md'); igual(v.le('plano.md').split('\n').at(-1), '### Do código'); await f.getByText('Visual', { exact: true }).first().click();
    });

    await confere('mudar um diagrama com o mouse muda só o bloco dele no arquivo', async () => {
      const antes = v.le('plano.md'); await f.locator('.doc .mm').first().click(); await f.getByText('Edit', { exact: true }).first().click(); await v.espera(500); await v.foto('vscode-diagrama');
      const { x, y, width, height } = await f.locator('.cv .node', { hasText: 'Fim' }).first().boundingBox(); await janela.mouse.dblclick(x + width / 2, y + height / 2); await v.espera(300);
      await tecla('Control+a'); await escreve('Pouso'); await tecla('Enter'); await v.espera(400); await f.getByText('Done', { exact: true }).first().click(); await v.salva('plano.md');
      igual(v.le('plano.md'), antes.replace('C[Fim]', 'C[Pouso]')); await f.locator('.doc .mm', { hasText: 'Pouso' }).first().waitFor();
    });
  } catch (e) { console.log('  ✗ parou:', e.message); await v.foto('vscode-parou'); await v.fecha(); return v.ruins() + 1; }
  await v.fecha(); return v.ruins();
};
