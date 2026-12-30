// O Laudinho com o Lauda parado: cochila, apronta uma cena, e para tudo quando alguém volta. E o chapéu, que convida a
// apoiar o Lauda de tempos em tempos. O relógio da página é adiantado, para não esperar os minutos de verdade.
//   npm run montar && npx vite preview --port 8080
//   node testes/navegador/mascote.js     LAUDA_URL troca o endereço; NAVEGADOR, o motor (chromium, firefox, webkit)
const playwright = require('playwright');

const URL_DO_LAUDA = process.env.LAUDA_URL || 'http://localhost:8080/';
const MOTOR = process.env.NAVEGADOR || 'chromium';

let falhas = 0;
function ok(nome, certo, visto) {
  if (!certo) falhas++;
  console.log(certo ? 'ok    ' : 'FALHA ', `${MOTOR}: ${nome}`, certo ? '' : JSON.stringify(visto ?? null).slice(0, 600));
}

/** o que se vê dele: se dorme, quantas coisas há em cena, o que o balão diz e a que distância ele está da barra */
function olha() {
  const desenho = document.querySelector('.mascot');
  if (!desenho) return null;
  const { bottom, height } = desenho.getBoundingClientRect();
  const [, , boca] = [...desenho.querySelectorAll('.face path')].map((linha) => linha.getAttribute('d'));
  return {
    // a boca redonda de quem ronca
    dorme: boca.includes('a2.5 2.8'),
    coisas: [...desenho.querySelectorAll('.props')].slice(0, 2).reduce((soma, lado) => soma + lado.children.length, 0),
    fala: document.querySelector('.balloon')?.textContent ?? '',
    fora: Math.round(bottom - (height * 3) / 180 - document.querySelector('[data-seat=bar]').getBoundingClientRect().top),
  };
}

(async () => {
  const navegador = await playwright[MOTOR].launch();
  const erros = [];
  /** o Lauda aberto no exemplo, com o Laudinho já na barra há alguns dias */
  async function abre({ dias = 0, ...opcoes } = {}) {
    const contexto = await navegador.newContext({ locale: 'pt-BR', viewport: { width: 1360, height: 860 }, ...opcoes });
    await contexto.addInitScript((dias) => {
      if (!localStorage.getItem('lauda')) localStorage.setItem('lauda', JSON.stringify({ chapeu: { desde: Date.now() - dias * 864e5 } }));
    }, dias);
    // a página de apoio não é aberta de verdade
    await contexto.route('https://github.com/**', (pedido) => pedido.fulfill({ contentType: 'text/html', body: 'apoio' }));
    const pagina = await contexto.newPage();
    pagina.setDefaultTimeout(8000);
    pagina.on('pageerror', (e) => erros.push(e.message));
    await pagina.clock.install();
    await pagina.goto(URL_DO_LAUDA);
    await pagina.getByText('Caderno de exemplo').first().click();
    await pagina.locator('.doc p').first().waitFor();
    // quadro a quadro, para ver o que acontece; aos pulos, quando só importa o fim
    const passa = (segundos) => pagina.clock.runFor(segundos * 1000);
    async function pula(segundos, passo = 2) {
      for (let i = 0; i < segundos; i += passo) await pagina.clock.fastForward(passo * 1000);
    }
    await passa(5);
    /** a pessoa sai por uns minutos e volta mexendo o mouse */
    async function volta() {
      await pula(130, 5);
      await pagina.mouse.move(500, 300);
      await pagina.mouse.move(540, 330);
      await passa(4);
    }
    const chapeu = () => pagina.locator('.mascot-layer .hat-brim').count();
    return { pagina, passa, pula, volta, chapeu, ve: () => pagina.evaluate(olha) };
  }

  const partes = [
    async () => {
      const { pagina, passa, pula, ve } = await abre();
      let visto = await ve();
      ok('chega à barra e cumprimenta', Math.abs(visto.fora) < 3 && visto.fala.length > 5, visto);
      await pula(100);
      ok('em menos de dois minutos, segue acordado', !(await ve()).dorme, await ve());
      await pula(30);
      visto = await ve();
      ok('depois, cochila', visto.dorme && !visto.coisas, visto);
      let coisas = 0;
      for (let i = 0; i < 60 && !coisas; i++) {
        await pula(2);
        coisas = (await ve()).coisas;
      }
      ok('e apronta uma cena', coisas > 0);
      await pagina.mouse.move(500, 300);
      await pagina.mouse.move(540, 330);
      await passa(3);
      visto = await ve();
      ok('com alguém de volta, ele para e diz o que estava fazendo', !visto.coisas && !visto.dorme && visto.fala.length > 5, visto);
    },
    async () => {
      const { pagina, passa, pula, ve } = await abre();
      let cenas = 0;
      let antes = 0;
      // entre duas cenas passam no máximo três minutos: cinco sem nenhuma, e elas acabaram
      for (let calmo = 0; calmo < 300 && cenas < 30; calmo += 5) {
        await pula(5, 5);
        const { coisas } = await ve();
        if (coisas) calmo = 0;
        if (coisas && !antes) cenas++;
        antes = coisas;
      }
      // aos pulos, os últimos movimentos dele ainda não acabaram
      await passa(5);
      await pagina.evaluate(() => {
        window.__quadros = 0;
        const pede = window.requestAnimationFrame;
        window.requestAnimationFrame = (f) => (window.__quadros++, pede(f));
      });
      await passa(20);
      const visto = { ...(await ve()), cenas, quadros: await pagina.evaluate(() => window.__quadros) };
      ok('se ninguém volta, as cenas acabam e ele só dorme, sem gastar quadros', cenas > 5 && cenas < 14 && visto.dorme && !visto.coisas && !visto.quadros, visto);
    },
    async () => {
      const { pagina, passa, pula, chapeu, ve } = await abre({ reducedMotion: 'reduce' });
      let coisas = 0;
      for (let i = 0; i < 80; i++) {
        await pula(5, 5);
        coisas += (await ve()).coisas;
      }
      const visto = await ve();
      ok('com os efeitos do sistema desligados, dorme e não faz cenas', !coisas && visto.dorme, { ...visto, coisas });
      await pagina.keyboard.press('Control+,');
      await pagina.locator('.ajustes [aria-label^="Ver o que tem no chapéu"]').click();
      await passa(3);
      ok('mas mostra o chapéu a quem clica nele, no pé das configurações', await chapeu());
    },
    async () => {
      const { pagina, passa, volta, chapeu } = await abre({ dias: 15 });
      await volta();
      ok('na volta de uma pausa, ele tira o chapéu', await chapeu());
      await pagina.mouse.move(300, 200);
      await pagina.mouse.click(700, 250);
      await passa(4);
      ok('mexer o mouse e clicar no texto não param a cena', await chapeu());
      const placa = pagina.locator('.rabbit-sign');
      ok('sem clique no chapéu, não há convite', !(await placa.count()));
      const { x, y, width } = await pagina.locator('.mascot-layer .hat-brim').boundingBox();
      await pagina.mouse.click(x + width / 2, y + 10);
      await passa(2.5);
      ok('um clique no chapéu mostra o coelho com a placa', (await placa.textContent()).includes('cenoura'), await placa.count());
      const [aba] = await Promise.all([pagina.context().waitForEvent('page'), placa.getByRole('button', { includeHidden: true }).click()]);
      ok('só o botão da placa abre a página de apoio', /\/docs\/apoiar\.md$/.test(aba.url()), aba.url());
      await aba.close();
      await passa(2);
      await pagina.evaluate(() => dispatchEvent(new Event('focus')));
      await passa(5);
      ok('na volta do navegador, o coelho agradece', (await placa.textContent()).includes('Obrigado'));
      await passa(16);
      ok('e tudo volta ao lugar', !(await chapeu()) && !(await placa.count()));
      await volta();
      ok('na pausa seguinte, o chapéu não aparece de novo', !(await chapeu()));
    },
    async () => {
      const { pagina, passa, volta, chapeu, ve } = await abre({ dias: 15 });
      await pagina.locator('.doc p').first().click();
      await volta();
      const antes = await chapeu();
      await pagina.keyboard.type('a');
      await passa(1);
      ok('na primeira letra, ele guarda o chapéu', antes && !(await ve()).coisas, await ve());
    },
    async () => {
      const { volta, chapeu } = await abre({ dias: 3 });
      await volta();
      ok('quem chegou há poucos dias não vê o chapéu', !(await chapeu()));
    },
  ];
  try {
    await Promise.all(partes.map((parte) => parte()));
    ok('nenhum erro na página', !erros.length, erros);
  } catch (e) {
    ok('chegar ao fim', false, e.stack);
  } finally {
    await navegador.close();
  }
  console.log(`${MOTOR}: ${falhas} falhas`);
  process.exit(falhas ? 1 : 0);
})();
