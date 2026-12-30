const { spawn, execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
// Windows: além dos testes, abre o lauda.exe que vai para as pessoas e fotografa a área de trabalho com ele
async function final() {
  const D = process.env.FOTOS || path.join(__dirname, 'fotos'), exe = process.env.LAUDA_FINAL; fs.mkdirSync(D, { recursive: true });
  const a = spawn(exe, [], { stdio: 'inherit' }); let saiu = null; a.on('exit', c => { saiu = c ?? 'fechado'; }); await new Promise(r => setTimeout(r, 9000));
  const t = execFileSync('powershell', ['-NoProfile', '-Command', `Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $b=[Windows.Forms.Screen]::PrimaryScreen.Bounds; $i=New-Object Drawing.Bitmap $b.Width,$b.Height; [Drawing.Graphics]::FromImage($i).CopyFromScreen(0,0,0,0,$i.Size); $i.Save('${path.join(D, 'final.png')}'); (Get-Process -Id ${a.pid} -ErrorAction SilentlyContinue).MainWindowTitle`]).toString().trim();
  const ok = saiu === null && t === 'Lauda'; console.log(ok ? 'ok     o lauda.exe final abre' : 'FALHA  o lauda.exe final não abriu: ' + saiu + ' ' + t); a.kill(); await new Promise(r => setTimeout(r, 2500)); return ok ? 0 : 1;
}
(async () => {
  let r = process.env.LAUDA_FINAL ? await final() : 0;
  for (const f of ['edicao', 'listas', 'arquivos', 'pastas', 'organizar', 'pdf', 'comentarios', 'diagramas', 'ajustes', 'mascote', 'idioma', process.platform === 'darwin' ? 'mac' : 'janela']) r += await require('./' + f + '.js')();
  process.exit(r ? 1 : 0);
})();
