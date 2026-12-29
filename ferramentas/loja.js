// Monta o pacote da Microsoft Store, no Windows, com o lauda.exe já montado: node ferramentas/loja.js
// Sai em saida/Lauda.msix, sem assinatura: quem assina é a loja.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const RAIZ = path.join(__dirname, '..'), LOJA = path.join(RAIZ, 'src-tauri/loja'), SAIDA = path.join(RAIZ, 'saida'), PASTA = path.join(SAIDA, 'pacote');
const id = JSON.parse(fs.readFileSync(path.join(LOJA, 'identidade.json'), 'utf8')), { version } = require('../package.json');
// a loja não aceita versão que começa com 0 nem mexida no quarto número: 0.1.0 vira 1.1.0.0, e 1.0.0 vira 2.0.0.0
const [a, b, c] = version.split('.').map(Number), versao = `${a + 1}.${b}.${c}.0`;
const KITS = 'C:/Program Files (x86)/Windows Kits/10/bin', num = v => v.split('.').reduce((t, x) => t * 1e5 + +x, 0);
const kit = fs.readdirSync(KITS).filter(v => fs.existsSync(path.join(KITS, v, 'x64/makeappx.exe')) && /^10\./.test(v)).sort((x, y) => num(x) - num(y)).pop();
const roda = (prog, ...args) => execFileSync(path.join(KITS, kit, 'x64', prog), args, { stdio: ['ignore', 'ignore', 'inherit'] });

fs.rmSync(SAIDA, { recursive: true, force: true }); fs.mkdirSync(PASTA, { recursive: true });
fs.cpSync(path.join(LOJA, 'Assets'), path.join(PASTA, 'Assets'), { recursive: true });
fs.copyFileSync(process.env.LAUDA || path.join(RAIZ, 'src-tauri/target/release/lauda.exe'), path.join(PASTA, 'lauda.exe'));
for (const f of ['LICENSE', 'LICENCAS-DE-TERCEIROS.md']) fs.copyFileSync(path.join(RAIZ, f), path.join(PASTA, f));
const xml = t => t.replace(/[&<>"]/g, s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[s]);
fs.writeFileSync(path.join(PASTA, 'AppxManifest.xml'), fs.readFileSync(path.join(LOJA, 'AppxManifest.xml'), 'utf8').replace(/@(\w+)@/g, (_, k) => xml({ ...id, versao }[k])));

// o índice dos ícones, com um tamanho para cada lugar do Windows, num arquivo só
const conf = path.join(SAIDA, 'pri.xml'); roda('makepri.exe', 'createconfig', '/cf', conf, '/dq', 'en-US', '/o');
fs.writeFileSync(conf, fs.readFileSync(conf, 'utf8').replace(/<packaging>[\s\S]*?<\/packaging>/, ''));
roda('makepri.exe', 'new', '/pr', PASTA, '/cf', conf, '/mn', path.join(PASTA, 'AppxManifest.xml'), '/of', path.join(PASTA, 'resources.pri'), '/o');
roda('makeappx.exe', 'pack', '/d', PASTA, '/p', path.join(SAIDA, 'Lauda.msix'), '/o');
console.log(`Lauda.msix ${versao}, ${id.identidade}` + (id.provisoria ? '. A identidade é provisória: serve para testar, e a loja não aceita.' : ''));
