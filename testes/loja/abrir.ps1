# Instala o pacote da loja numa máquina descartável, abre pelo menu Iniciar e por um arquivo .md, e desinstala.
# Nunca rode no seu computador: o Windows passa a confiar num certificado feito aqui.
param([string]$Pacote = 'saida/Lauda.msix', [string]$Fotos = 'testes/app/fotos')
$ErrorActionPreference = 'Stop'
if (-not $env:CI) { throw 'só no GitHub: este teste muda os certificados do computador' }
New-Item -ItemType Directory -Force $Fotos | Out-Null; $ruim = 0
function Confere($nome, $certo) { if ($certo) { "ok     $nome" } else { "FALHA  $nome"; $script:ruim++ } }
function Foto($nome) {
  Add-Type -AssemblyName System.Windows.Forms, System.Drawing
  $b = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $i = New-Object Drawing.Bitmap $b.Width, $b.Height
  [Drawing.Graphics]::FromImage($i).CopyFromScreen(0, 0, 0, 0, $i.Size); $i.Save((Join-Path (Resolve-Path $Fotos) "$nome.png"))
}
function Titulo($id) { for ($n = 0; $n -lt 40; $n++) { Start-Sleep -Milliseconds 500; $t = (Get-Process -Id $id -ErrorAction SilentlyContinue).MainWindowTitle; if ($t -and ($t -ne 'Lauda' -or $n -gt 16)) { break } }; $t }

# assina uma cópia só para este teste; na loja, quem assina é a Microsoft
Add-Type -AssemblyName System.IO.Compression.FileSystem
$z = [IO.Compression.ZipFile]::OpenRead((Resolve-Path $Pacote)); $r = New-Object IO.StreamReader ($z.GetEntry('AppxManifest.xml').Open()); [xml]$m = $r.ReadToEnd(); $r.Close(); $z.Dispose()
$copia = Join-Path $env:RUNNER_TEMP 'Lauda-assinado.msix'; Copy-Item $Pacote $copia -Force
$cert = New-SelfSignedCertificate -Type Custom -Subject $m.Package.Identity.Publisher -KeyUsage DigitalSignature -FriendlyName 'Teste do Lauda' -CertStoreLocation Cert:\CurrentUser\My -TextExtension @('2.5.29.37={text}1.3.6.1.5.5.7.3.3', '2.5.29.19={text}')
$cer = Join-Path $env:RUNNER_TEMP 'teste.cer'; Export-Certificate -Cert $cert -FilePath $cer | Out-Null; Import-Certificate -FilePath $cer -CertStoreLocation Cert:\LocalMachine\TrustedPeople | Out-Null
$sign = Get-ChildItem 'C:\Program Files (x86)\Windows Kits\10\bin\10.*\x64\signtool.exe' | Sort-Object { [version]$_.Directory.Parent.Name } | Select-Object -Last 1
& $sign.FullName sign /fd SHA256 /sha1 $cert.Thumbprint $copia; if ($LASTEXITCODE) { throw 'não assinou' }

Add-AppxPackage $copia
$p = Get-AppxPackage $m.Package.Identity.Name; Confere "instala: $($p.PackageFullName)" ($p.Version -eq $m.Package.Identity.Version)
$app = "$($p.PackageFamilyName)!Lauda"

Add-Type -TypeDefinition @'
using System; using System.Runtime.InteropServices;
[ComImport, Guid("2e941141-7f97-4756-ba1d-9decde894a3d"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAbre {
  void ActivateApplication([MarshalAs(UnmanagedType.LPWStr)] string app, [MarshalAs(UnmanagedType.LPWStr)] string args, int op, out uint pid);
  void ActivateForFile([MarshalAs(UnmanagedType.LPWStr)] string app, IntPtr itens, [MarshalAs(UnmanagedType.LPWStr)] string verbo, out uint pid);
}
[ComImport, Guid("45BA127D-10A8-46EA-8AB7-56EA9078943C")] class Abridor { }
public static class Loja {
  [DllImport("shell32.dll", CharSet = CharSet.Unicode, PreserveSig = false)] static extern void SHCreateItemFromParsingName(string p, IntPtr c, ref Guid g, out IntPtr i);
  [DllImport("shell32.dll", PreserveSig = false)] static extern void SHCreateShellItemArrayFromShellItem(IntPtr i, ref Guid g, out IntPtr a);
  public static uint App(string app) { uint p; ((IAbre)new Abridor()).ActivateApplication(app, null, 0, out p); return p; }
  public static uint Arquivo(string app, string f) {
    Guid item = new Guid("43826d1e-e718-42ee-bc55-a1e261c37bfe"), lista = new Guid("b63ea76d-1f85-456f-a19c-48159efa858b"); IntPtr i, a; uint p;
    SHCreateItemFromParsingName(f, IntPtr.Zero, ref item, out i); SHCreateShellItemArrayFromShellItem(i, ref lista, out a);
    ((IAbre)new Abridor()).ActivateForFile(app, a, "open", out p); return p;
  }
}
'@
$id = [Loja]::App($app); $t = Titulo $id; Start-Sleep 3; Foto 'loja-inicio'; Confere "abre pelo menu Iniciar: $t" ($t -eq 'Lauda')
Confere 'os dados do app ficam na pasta do pacote' (Test-Path "$env:LOCALAPPDATA\Packages\$($p.PackageFamilyName)\LocalCache\Local\app.lauda.editor")
Stop-Process -Id $id -Force; Start-Sleep 2

$pasta = Join-Path $env:RUNNER_TEMP 'Meus textos'; New-Item -ItemType Directory -Force $pasta | Out-Null; $f = Join-Path $pasta 'Primeira nota.md'
[IO.File]::WriteAllText($f, "# Primeira nota`n`nAberta por um **arquivo**.`n")
$id = [Loja]::Arquivo($app, $f); $t = Titulo $id; Start-Sleep 3; Foto 'loja-arquivo'; Confere "abre um .md com dois cliques: $t" ($t -like 'Primeira nota*Lauda')
Stop-Process -Id $id -Force -ErrorAction SilentlyContinue; Start-Sleep 2

Remove-AppxPackage $p.PackageFullName; Confere 'desinstala' (-not (Get-AppxPackage $m.Package.Identity.Name))
exit $ruim
