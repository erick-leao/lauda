// Abre um VS Code de verdade, separado do da pessoa, com a extensão instalada pelo pacote, e devolve a janela dele.
//   VSCODE: o comando "code" (padrão: o do sistema); PACOTE: o .vsix (padrão: o que está em saida/)
const fs = require('fs'), os = require('os'), path = require('path'), { spawn, execFileSync } = require('child_process');
const { chromium } = require('playwright');
const CODE = process.env.VSCODE || 'code', RAIZ = path.join(__dirname, '../..');
const PACOTE = process.env.PACOTE || path.join(RAIZ, 'saida', `lauda-vscode-${require('../../vscode/package.json').version}.vsix`);
const FOTOS = process.env.FOTOS || path.join(__dirname, '../app/fotos');
const espera = ms => new Promise(r => setTimeout(r, ms));

/** tenta até dar certo; o motivo do erro é o da última tentativa */
async function ate(oQue, fn, limite = 15000) {
  const fim = Date.now() + limite; let erro;
  do { try { const v = await fn(); if (v) return v; erro = null; } catch (e) { erro = e; } await espera(100); } while (Date.now() < fim);
  throw new Error(`não aconteceu: ${oQue}${erro ? ` (${erro.message.split('\n')[0]})` : ''}`);
}

module.exports = async function abre(arquivos, { ajustes = {}, porta = +process.env.PORTA || 9333, idioma, argumentos = [], nome = 'Notas' } = {}) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'lauda-vscode-')), pasta = path.join(base, nome), dados = path.join(base, 'dados'), ext = path.join(base, 'ext');
  for (const [nome, texto] of Object.entries(arquivos)) { const a = path.join(pasta, nome); fs.mkdirSync(path.dirname(a), { recursive: true }); fs.writeFileSync(a, texto); }
  fs.mkdirSync(path.join(dados, 'User'), { recursive: true });
  fs.writeFileSync(path.join(dados, 'User/settings.json'), JSON.stringify({ 'security.workspace.trust.enabled': false, 'workbench.startupEditor': 'none', 'telemetry.telemetryLevel': 'off', 'update.mode': 'none', 'extensions.autoUpdate': false, 'window.restoreWindows': 'none', 'files.simpleDialog.enable': true, 'window.dialogStyle': 'custom', 'chat.disableAIFeatures': true, 'git.openRepositoryInParentFolders': 'never', ...ajustes }));
  const comuns = ['--no-sandbox', '--user-data-dir', dados, '--extensions-dir', ext];
  execFileSync(CODE, [...comuns, '--install-extension', PACOTE], { stdio: 'pipe' });
  const processo = spawn(CODE, [...comuns, ...(idioma ? ['--locale', idioma] : []), '--disable-gpu', '--skip-welcome', '--skip-release-notes', '--disable-workspace-trust', `--remote-debugging-port=${porta}`, '--window-size=1400,900', ...argumentos, '--wait', pasta], { stdio: 'pipe', detached: true });
  let saida = ''; processo.stdout.on('data', d => saida += d); processo.stderr.on('data', d => saida += d);
  const nav = await ate('o VS Code abrir', () => chromium.connectOverCDP(`http://127.0.0.1:${porta}`), 40000);
  const janela = await ate('a janela aparecer', async () => { for (const p of nav.contexts().flatMap(c => c.pages())) if (await p.locator('.monaco-workbench').count()) return p; }, 40000);
  await janela.locator('.explorer-folders-view').first().waitFor({ timeout: 30000 });
  /** a página do Lauda que está na tela: as outras abas continuam carregadas, escondidas */
  const lauda = () => ate('a página do Lauda', async () => {
    const quadros = janela.frames().filter(f => /fake\.html/.test(f.url()));
    for (const f of quadros) if (await (await f.parentFrame().frameElement()).isVisible() && await f.locator('#raiz .app').count()) return f;
  });
  janela.setDefaultTimeout(8000);
  const foto = async nome => { fs.mkdirSync(FOTOS, { recursive: true }); await janela.screenshot({ path: path.join(FOTOS, nome + '.png') }); };
  const aba = nome => janela.locator('.tab', { hasText: nome }), suja = async nome => /\bdirty\b/.test(await aba(nome).first().getAttribute('class'));
  let ruins = 0;
  return {
    janela, pasta, base, lauda, ate, espera, foto, aba, suja, ruins: () => ruins,
    /** um passo do teste: diz se deu certo e segue para o próximo */
    confere: async (oQue, fn) => { try { await fn(); console.log('  ✓', oQue); } catch (e) { ruins++; console.log('  ✗', oQue, '\n     ', e.message.split('\n').slice(0, 12).join('\n      ')); await foto(`vscode-erro-${porta}-${ruins}`).catch(() => {}); } },
    igual: (a, b) => { if (a !== b) throw new Error(`esperava ${JSON.stringify(b)}\nveio     ${JSON.stringify(a)}`); },
    tecla: t => janela.keyboard.press(t), escreve: (t, delay = 15) => janela.keyboard.type(t, { delay }),
    /** abre pela lista do VS Code e passa para o Lauda pelo botão da aba */
    abreNoLauda: async nome => { await janela.locator('.explorer-folders-view .monaco-list-row', { hasText: nome }).first().click(); await aba(nome).first().waitFor(); await janela.locator('.editor-actions [aria-label^="Open in Lauda"]').first().click(); const f = await lauda(); await f.locator('.doc').waitFor(); return f; },
    noFim: async (f, texto) => { await f.locator('.doc p', { hasText: texto }).first().click(); await janela.keyboard.press('End'); },
    salva: async nome => { await janela.keyboard.press('Control+s'); await espera(300); await ate('a aba ficar limpa', async () => !(await suja(nome))); },
    le: nome => fs.readFileSync(path.join(pasta, nome), 'utf8'),
    grava: (nome, texto) => fs.writeFileSync(path.join(pasta, nome), texto),
    existe: nome => fs.existsSync(path.join(pasta, nome)),
    comando: async texto => { await janela.keyboard.press('F1'); await janela.locator('.quick-input-widget input').first().waitFor(); await janela.keyboard.type(texto); await espera(500); await janela.keyboard.press('Enter'); await espera(400); },
    saida: () => saida,
    // o comando "code" solta a janela num processo à parte: fechar só o comando deixa o VS Code vivo, e o próximo teste cairia nele
    fecha: async () => {
      const fechou = nav.newBrowserCDPSession().then(s => s.send('Browser.close')).catch(() => {}); // a resposta pode não chegar: a conexão cai junto
      await Promise.race([fechou, espera(2000)]); await Promise.race([nav.close().catch(() => {}), espera(2000)]);
      await ate('o VS Code fechar', () => fetch(`http://127.0.0.1:${porta}/json/version`).then(() => false, () => true)); try { process.kill(-processo.pid); } catch {}
      for (let n = 0; n < 10; n++) { await espera(300); try { fs.rmSync(base, { recursive: true, force: true }); return; } catch {} }
    },
  };
};
