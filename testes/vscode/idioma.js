// O idioma pedido nos ajustes, e o Lauda como editor de todo .md, como o README ensina.
const abre = require('./driver');

module.exports = async () => {
  const v = await abre({ 'plano.md': '# Plano\n\nTexto.\n' }, { ajustes: { 'lauda.language': 'pt', 'workbench.editorAssociations': { '*.md': 'lauda.editor' } } });
  try {
    await v.confere('com a associação, o .md abre direto no Lauda, no idioma dos ajustes', async () => {
      await v.janela.locator('.explorer-folders-view .monaco-list-row', { hasText: 'plano.md' }).first().click();
      const f = await v.lauda(); await f.locator('.doc h1', { hasText: 'Plano' }).waitFor(); await f.getByText('Dividido', { exact: true }).waitFor(); await v.foto('vscode-idioma');
    });
  } catch (e) { console.log('  ✗ parou:', e.message); await v.fecha(); return v.ruins() + 1; }
  await v.fecha(); return v.ruins();
};
