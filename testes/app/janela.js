// Os botões da janela, que o Lauda desenha no Windows e no Linux: o de maximizar mostra o que o próximo clique faz.
const { spawn } = require('child_process'), espera = t => new Promise(r => setTimeout(r, t));

// no Linux quem maximiza é o gerenciador de janelas, e a tela sem monitor dos testes não tem um
async function gerenciador() {
  if (process.platform !== 'linux' || process.env.DISPLAY) return () => { };
  const tela = ':' + (180 + Math.floor(Math.random() * 100)), abertos = [];
  const abre = (nome, a) => { const p = spawn(nome, a, { stdio: 'ignore', env: { ...process.env, DISPLAY: tela } }); p.on('error', e => console.log(nome + ': ' + e.message)); abertos.unshift(p); };
  abre('Xvfb', [tela, '-screen', '0', '1400x900x24']); await espera(900); abre('openbox', []); await espera(600);
  process.env.DISPLAY = tela; return () => { delete process.env.DISPLAY; abertos.forEach(p => p.kill()); };
}

module.exports = async () => {
  const fecha = await gerenciador();
  try {
    return await require('./driver.js')('janela', async ({ ex, w, click, ok, foto }) => {
      const M = '[aria-label="Maximizar"]', R = '[aria-label="Restaurar"]';
      // quem diz se está maximizada é o sistema: numa tela pequena, a janela já ocupa a largura toda antes
      const olha = async () => {
        await ex(() => { window.__cheia = null; window.__TAURI__.window.getCurrentWindow().isMaximized().then(v => { window.__cheia = v; }); }); await w(60);
        return ex((M, R) => { const b = document.querySelector(M + ',' + R); return { nome: b?.getAttribute('aria-label'), dica: b?.title, desenho: b?.querySelector('path').getAttribute('d'), cheia: window.__cheia, tam: [innerWidth, innerHeight] }; }, M, R);
      };
      // a janela responde quando o sistema termina a animação
      const vira = async nome => { let v; for (let i = 0; i < 30; i++) { v = await olha(); if (v.nome === nome) break; await w(100); } await w(500); return olha(); };
      const antes = await olha(); ok('começa oferecendo maximizar', antes.nome === 'Maximizar' && antes.cheia === false, antes);
      await click(M); const cheia = await vira('Restaurar'); await foto('1-maximizada');
      ok('o botão maximiza a janela', cheia.cheia === true, [antes, cheia]);
      ok('maximizada, o ícone e o nome mudam', cheia.nome === 'Restaurar' && cheia.dica === 'Restaurar' && cheia.desenho !== antes.desenho, [antes, cheia]);
      if (cheia.nome === 'Restaurar') await click(R); else await click(M);
      const volta = await vira('Maximizar'); await foto('2-restaurada');
      ok('de volta ao tamanho menor, o ícone volta', volta.cheia === false && volta.desenho === antes.desenho && volta.nome === 'Maximizar', [antes, volta]);
      // por fora do botão, como nos dois cliques no topo, no atalho do sistema ou arrastando até a borda
      const muda = () => ex(() => { window.__TAURI__.window.getCurrentWindow().toggleMaximize(); });
      await muda(); const fora = await vira('Restaurar'); ok('acompanha a janela maximizada sem o botão', fora.nome === 'Restaurar' && fora.cheia === true, fora);
      await muda(); const fim = await vira('Maximizar'); ok('e quando ela volta', fim.nome === 'Maximizar' && fim.cheia === false, fim);
    });
  } finally { fecha(); }
};
if (require.main === module) module.exports().then(r => process.exit(r ? 1 : 0));
