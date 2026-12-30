// As linhas animadas dos diagramas andam, também com os efeitos de animação do sistema desligados.
//   npm run montar && npx vite preview --port 8080
//   node testes/navegador/animacao.js     LAUDA_URL troca o endereço; NAVEGADOR, o motor (chromium, firefox, webkit)
const playwright = require('playwright');

const URL_DO_LAUDA = process.env.LAUDA_URL || 'http://localhost:8080/';
const MOTOR = process.env.NAVEGADOR || 'chromium';
const DESENHO = `flowchart LR
  A e1@--> B
  B e2@--> C
  C e3@--> D
  D --> E
  e1@{ animation: slow }
  e2@{ animation: fast }
  e3@{ step: 1 }
`;
// no desenho com posições livres, quem traça as ligações é o Lauda, e não o Mermaid
const LIVRE = DESENHO + '  %% layout A:0,0 B:200,60 C:400,0 D:600,60 E:800,0\n';
const DOCUMENTO = [DESENHO, LIVRE].map((codigo) => '```mermaid\n' + codigo + '```\n').join('\nE solto:\n\n');

let falhas = 0;
function ok(nome, certo, visto) {
  if (!certo) falhas++;
  console.log(certo ? 'ok    ' : 'FALHA ', `${MOTOR}: ${nome}`, certo ? '' : JSON.stringify(visto ?? null).slice(0, 600));
}

/** acompanha um desenho por um tempo e diz quais ligações se mexeram e se a bolinha andou */
function observa(desenho) {
  const linhas = [...desenho.querySelectorAll('path[data-edge]')];
  const bolinha = desenho.querySelector('.edge-step-dot');
  const passos = linhas.map(() => new Set()), lugares = new Set();
  return new Promise((pronto) => {
    const fim = performance.now() + 4000;
    (function olha() {
      linhas.forEach((linha, i) => passos[i].add(getComputedStyle(linha).strokeDashoffset));
      const { x, width } = bolinha.getBoundingClientRect();
      if (getComputedStyle(bolinha).display !== 'none' && width > 1) lugares.add(Math.round(x));
      if (performance.now() < fim) requestAnimationFrame(olha);
      else pronto({ linhas: passos.map((p) => p.size > 5), bolinha: lugares.size > 5 });
    })();
  });
}

(async () => {
  const zip = await import('@zip.js/zip.js');
  zip.configure({ useWebWorkers: false });
  const saida = new zip.ZipWriter(new zip.Uint8ArrayWriter());
  await saida.add('Desenhos.md', new zip.TextReader(DOCUMENTO));
  const arquivo = Buffer.from(await saida.close());
  const navegador = await playwright[MOTOR].launch();
  try {
    for (const [reducedMotion, sistema] of [['no-preference', 'efeitos ligados'], ['reduce', 'efeitos desligados']]) {
      const contexto = await navegador.newContext({ locale: 'pt-BR', viewport: { width: 1360, height: 860 }, reducedMotion });
      const pagina = await contexto.newPage();
      pagina.setDefaultTimeout(8000);
      await pagina.goto(URL_DO_LAUDA);
      const escolha = pagina.waitForEvent('filechooser');
      await pagina.locator('.home').getByRole('button', { name: 'Abrir ZIP', exact: true }).click();
      await (await escolha).setFiles({ name: 'desenhos.zip', mimeType: 'application/zip', buffer: arquivo });
      await pagina.waitForFunction(() => document.querySelectorAll('.doc svg.dgv').length === 2);
      const desenhos = pagina.locator('.doc svg.dgv');
      const vistos = await Promise.all([0, 1].map((i) => desenhos.nth(i).evaluate(observa)));
      for (const [i, posicao] of ['automática', 'livre'].entries()) {
        const visto = vistos[i];
        ok(`${sistema}, posição ${posicao}: a linha lenta e a rápida andam, e as outras não`, visto.linhas.join() === 'true,true,false,false', visto);
        ok(`${sistema}, posição ${posicao}: a bolinha do passo a passo anda`, visto.bolinha, visto);
      }
      await contexto.close();
    }
  } catch (e) {
    ok('chegar ao fim', false, e.stack);
  } finally {
    await navegador.close();
  }
  console.log(`${MOTOR}: ${falhas} falhas`);
  process.exit(falhas ? 1 : 0);
})();
