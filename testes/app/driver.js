// Abre o app de verdade e conversa com ele por WebDriver: WebKitGTK no Linux, WebView2 no Windows.
// No Mac não existe WebDriver para o WKWebView; lá a conversa é com src-tauri/src/teste_mac.rs (ver driver-mac.js).
const { spawn, spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
const WIN = process.platform === 'win32', espera = t => new Promise(r => setTimeout(r, t));
const APP = process.env.LAUDA || path.join(__dirname, '../../src-tauri/target/release', WIN ? 'lauda.exe' : 'lauda');
const DRIVER = process.env.DRIVER || (WIN ? path.join(process.env.EDGEWEBDRIVER || '', 'msedgedriver.exe') : '/usr/bin/WebKitWebDriver');
const FOTOS = process.env.FOTOS || path.join(__dirname, 'fotos');
const TECLA = { Enter: '\uE007', Tab: '\uE004', Back: '\uE003', Ctrl: '\uE009', Shift: '\uE008', End: '\uE010', Esc: '\uE00C' };

// foto da área de trabalho inteira, com a janela de verdade (só no Windows)
const area = arq => { fs.mkdirSync(FOTOS, { recursive: true }); spawnSync('powershell', ['-NoProfile', '-Command', `Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $b=[Windows.Forms.Screen]::PrimaryScreen.Bounds; $i=New-Object Drawing.Bitmap $b.Width,$b.Height; [Drawing.Graphics]::FromImage($i).CopyFromScreen(0,0,0,0,$i.Size); $i.Save('${path.join(FOTOS, arq + '.png')}')`], { stdio: 'inherit' }); };

module.exports = process.platform === 'darwin' ? require('./driver-mac.js') : async (nome, fn) => {
  const tela = f => { if (WIN) area(nome + '-' + f); };
  let xv, ruim = 0, n = 0, s; const env = { ...process.env, TAURI_AUTOMATION: 'true', TAURI_WEBVIEW_AUTOMATION: 'true' };
  if (!WIN) env.XDG_DATA_HOME = fs.mkdtempSync(path.join(require('os').tmpdir(), 'lauda-dados-')); // começa sem recentes
  if (!WIN && !env.DISPLAY) { env.DISPLAY = ':' + (80 + Math.floor(Math.random() * 100)); xv = spawn('Xvfb', [env.DISPLAY, '-screen', '0', '1400x900x24'], { stdio: 'ignore' }); await espera(900); }
  const porta = 4700 + Math.floor(Math.random() * 200); let app;
  if (WIN) { // o app abre primeiro, com a porta de depuração do WebView2, e o driver se liga a ele
    env.WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = '--remote-debugging-port=' + (porta + 1000); env.WEBVIEW2_USER_DATA_FOLDER = fs.mkdtempSync(path.join(require('os').tmpdir(), 'lauda-dados-'));
    app = spawn(APP, [], { env, stdio: 'inherit' }); app.on('exit', c => { console.log(nome + ': o app fechou com código ' + c); app = null; });
    let viu = null; for (let i = 0; i < 40 && !viu; i++) { await espera(500); viu = await fetch('http://127.0.0.1:' + (porta + 1000) + '/json/version').then(r => r.json()).catch(() => null); }
    if (!viu) { console.log(nome + ': o WebView2 não respondeu na porta de depuração; app ' + (app ? 'aberto' : 'fechado')); tela('sem-resposta'); spawnSync('powershell', ['-NoProfile', '-Command', "Get-CimInstance Win32_Process | Where-Object { $_.Name -match 'webview2|lauda' } | ForEach-Object { $_.CommandLine }"], { stdio: 'inherit' }); }
  }
  const dr = spawn(DRIVER, ['--port=' + porta], { env, stdio: 'ignore' }); dr.on('error', e => console.log('driver: ' + e.message)); await espera(1200);
  const rq = async (m, p, b) => { const r = await fetch('http://127.0.0.1:' + porta + p, { method: m, body: b ? JSON.stringify(b) : undefined }), j = await r.json(); if (j.value && j.value.error) throw new Error(j.value.error + ': ' + j.value.message.slice(0, 400)); return j.value; };
  const ok = (t, x, g) => { n++; if (!x) ruim++; console.log(x ? 'ok    ' : 'FALHA ', nome + ': ' + t, x ? '' : JSON.stringify(g ?? null).slice(0, 600)); };
  try {
    const v = await rq('POST', '/session', { capabilities: { alwaysMatch: WIN ? { browserName: 'webview2', 'ms:edgeOptions': { debuggerAddress: '127.0.0.1:' + (porta + 1000) } } : { 'webkitgtk:browserOptions': { binary: APP, args: [] } } } });
    s = '/session/' + v.sessionId; console.log(nome + ': ' + v.capabilities.browserName + ' ' + v.capabilities.browserVersion);
    const ex = (f, ...a) => rq('POST', s + '/execute/sync', { script: 'return (' + f + ').apply(null,arguments)', args: a });
    const act = a => rq('POST', s + '/actions', { actions: a }), ptr = l => act([{ type: 'pointer', id: 'm', parameters: { pointerType: 'mouse' }, actions: l }]);
    const at = (x, y, d = 0) => ({ type: 'pointerMove', duration: d, x: Math.round(x), y: Math.round(y), origin: 'viewport' }), dn = { type: 'pointerDown', button: 0 }, up = { type: 'pointerUp', button: 0 };
    const box = q => ex(q => { const e = document.querySelector(q); if (!e) throw new Error('não achei ' + q); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, q);
    const click = async q => { const [x, y] = await box(q); await ptr([at(x, y), dn, up]); await espera(250); }, hover = async q => { const [x, y] = await box(q); await ptr([at(x - 3, y), at(x, y, 60)]); await espera(250); };
    const type = async t => { await act([{ type: 'key', id: 'k', actions: [...t].flatMap(c => [{ type: 'keyDown', value: c }, { type: 'keyUp', value: c }]) }]); await espera(150); };
    const key = async (...k) => { const v = k.map(x => TECLA[x] || x); await act([{ type: 'key', id: 'k', actions: [...v.map(c => ({ type: 'keyDown', value: c })), ...[...v].reverse().map(c => ({ type: 'keyUp', value: c }))] }]); await espera(200); };
    const foto = async f => { fs.mkdirSync(FOTOS, { recursive: true }); fs.writeFileSync(path.join(FOTOS, nome + '-' + f + '.png'), Buffer.from(await rq('GET', s + '/screenshot'), 'base64')); };
    for (let i = 0; i < 40 && !(await ex(() => !!window.__app).catch(() => false)); i++) await espera(250); await espera(800);
    tela('janela'); await fn({ ex, w: espera, ptr, at, dn, up, click, hover, type, key, foto, ok });
  } catch (e) { ok('chegar ao fim', false, e.stack); } finally { try { if (s) await rq('DELETE', s); } catch (e) { } dr.kill(); if (app) app.kill(); if (xv) xv.kill(); }
  console.log(`${nome}: ${ruim} falhas de ${n}`); return ruim;
};
