// Escolhe o idioma do app como a tela inicial faz e espera a página carregar de novo. Sem idioma, volta a seguir o computador.
const espera = t => new Promise(r => setTimeout(r, t));
module.exports = async (ex, id) => {
  await ex(id => { const v = JSON.parse(localStorage.getItem('lauda') || '{}'); if (id) v.idioma = id; else delete v.idioma; localStorage.setItem('lauda', JSON.stringify(v)); window.__velha = true; setTimeout(() => location.reload(), 50); }, id);
  await module.exports.nova(ex);
};
module.exports.nova = async ex => { for (let i = 0; i < 60; i++) { await espera(200); if (await ex(() => !!window.__app && !window.__velha).catch(() => false)) break; } await espera(700); };
