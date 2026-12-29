// Monta o pacote da extensão do VS Code, com a extensão já montada: npm run montar:vscode && npm run pacote:vscode
// Sai em saida/lauda-vscode-<versão>.vsix. Precisa das ferramentas dela: npm ci --prefix vscode
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const RAIZ = path.join(__dirname, '..'), PASTA = path.join(RAIZ, 'vscode'), SAIDA = path.join(RAIZ, 'saida');
const { version } = require('../vscode/package.json');

// o que o pacote leva e já existe no repositório; as cópias ficam fora do Git
const COPIAS = { 'LICENSE': 'LICENSE', 'LICENCAS-DE-TERCEIROS.md': 'LICENCAS-DE-TERCEIROS.md', 'src-tauri/icons/icon.png': 'icon.png', 'marca/simbolo.svg': 'icons/light.svg', 'marca/simbolo-fundo-escuro.svg': 'icons/dark.svg' };
fs.mkdirSync(path.join(PASTA, 'icons'), { recursive: true }); fs.mkdirSync(SAIDA, { recursive: true });
for (const [de, para] of Object.entries(COPIAS)) fs.copyFileSync(path.join(RAIZ, de), path.join(PASTA, para));

const pacote = path.join(SAIDA, `lauda-vscode-${version}.vsix`);
// as bibliotecas já estão dentro de dist: nada de node_modules vai junto
execFileSync(process.execPath, [require.resolve('@vscode/vsce/vsce', { paths: [PASTA] }), 'package', '--no-dependencies', '--out', pacote], { cwd: PASTA, stdio: 'inherit' });
