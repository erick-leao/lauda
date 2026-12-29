#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod arquivos;
mod lixeira;
#[cfg(target_os = "macos")]
mod mac;
mod pdf;
#[cfg(all(target_os = "macos", feature = "teste"))]
mod teste_mac;
use arquivos::{Doc, Lista};
use serde::Serialize;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{AppHandle, Manager, State};
use tauri_plugin_dialog::DialogExt;

#[derive(Default)]
struct Raiz(Mutex<Option<PathBuf>>);
impl Raiz {
    fn pega(&self) -> Result<PathBuf, String> {
        self.0.lock().unwrap().clone().ok_or_else(|| "nenhuma pasta aberta".into())
    }
}

#[derive(Serialize)]
struct Aberta {
    raiz: String,
    nome: String,
    sel: Option<String>,
    docs: Vec<Doc>,
    imagens: Vec<String>,
    vazias: Vec<String>,
    cortado: bool,
}

#[tauri::command(async)]
fn escolher(app: AppHandle, raiz: State<Raiz>, tipo: String, titulo: String, nome: String, pasta: Option<String>) -> Option<String> {
    let mut d = app.dialog().file().set_title(titulo);
    if let Some(p) = pasta.and_then(|p| raiz.pega().ok().map(|r| r.join(p))).filter(|p| p.is_dir()) { d = d.set_directory(p); }
    let md = |d: tauri_plugin_dialog::FileDialogBuilder<_>| d.add_filter("Markdown", &["md", "markdown"]);
    let p = match tipo.as_str() {
        "pasta" => d.blocking_pick_folder(),
        "arquivo" => md(d).blocking_pick_file(),
        "pdf" => d.add_filter("PDF", &["pdf"]).set_file_name(nome).blocking_save_file(),
        _ => md(d).set_file_name(nome).blocking_save_file(),
    }?;
    Some(p.into_path().ok()?.to_string_lossy().into_owned())
}

/// Abre uma pasta, ou a pasta de um arquivo já com ele escolhido.
#[tauri::command(async)]
fn abrir(app: AppHandle, raiz: State<Raiz>, caminho: String, novo: bool) -> Result<Aberta, String> {
    let p = PathBuf::from(&caminho);
    if novo && !p.exists() {
        let (d, n) = (p.parent().ok_or("caminho inválido")?, p.file_name().ok_or("caminho inválido")?.to_string_lossy().into_owned());
        let n = if arquivos::eh_md(&n) { n } else { format!("{n}.md") };
        let t = n.rsplit_once('.').map(|x| x.0.to_string()).unwrap_or_default();
        arquivos::gravar(d, &n, format!("# {t}\n").as_bytes(), None)?;
        return abrir(app, raiz, d.join(n).to_string_lossy().into_owned(), false);
    }
    let p = dunce::canonicalize(p).map_err(|_| "sumiu".to_string())?;
    let (d, sel) = if p.is_dir() { (p, None) } else {
        let n = p.file_name().map(|x| x.to_string_lossy().into_owned());
        (p.parent().ok_or("caminho inválido")?.to_path_buf(), n)
    };
    let l = arquivos::listar(&d);
    let mut nomes: Vec<String> = l.docs.into_iter().map(|x| x.p).collect();
    if let Some(s) = &sel {
        if !nomes.contains(s) { nomes.push(s.clone()); }
    }
    let docs = nomes.iter().filter_map(|n| arquivos::ler(&d, n).ok()).collect();
    app.asset_protocol_scope().allow_directory(&d, true).map_err(|e| e.to_string())?;
    *raiz.0.lock().unwrap() = Some(d.clone());
    let texto = d.to_string_lossy().into_owned();
    Ok(Aberta {
        nome: d.file_name().map(|x| x.to_string_lossy().into_owned()).unwrap_or_else(|| texto.clone()),
        raiz: texto, sel, docs, imagens: l.imagens, vazias: l.vazias, cortado: l.cortado,
    })
}
#[tauri::command(async)]
fn listar(raiz: State<Raiz>) -> Result<Lista, String> {
    Ok(arquivos::listar(&raiz.pega()?))
}
#[tauri::command(async)]
fn ler(raiz: State<Raiz>, p: String) -> Result<Doc, String> {
    arquivos::ler(&raiz.pega()?, &p)
}
#[tauri::command(async)]
fn gravar(raiz: State<Raiz>, base: String, p: String, m: String, visto: Option<String>) -> Result<String, String> {
    let r = raiz.pega()?;
    // a pasta pode ter sido trocada enquanto a gravação esperava
    if r.to_string_lossy() != base { return Err("outra pasta".into()); }
    if !arquivos::eh_md(&p) { return Err("só arquivos .md".into()); }
    arquivos::gravar(&r, &p, m.as_bytes(), visto.as_deref())
}
#[tauri::command(async)]
fn gravar_imagem(raiz: State<Raiz>, p: String, dados: Vec<u8>) -> Result<String, String> {
    arquivos::gravar(&raiz.pega()?, &p, &dados, None)
}
#[tauri::command(async)]
fn criar_pasta(raiz: State<Raiz>, p: String) -> Result<(), String> {
    std::fs::create_dir_all(arquivos::dentro(&raiz.pega()?, &p)?).map_err(|e| e.to_string())
}
/// O último PDF gravado: só ele a interface pode pedir para abrir.
#[derive(Default)]
struct UltimoPdf(Mutex<Option<PathBuf>>);
/// Grava em PDF a folha que a interface deixou pronta na página, e devolve o nome com que ela ficou.
#[tauri::command(async)]
fn exportar_pdf(app: AppHandle, ultimo: State<UltimoPdf>, destino: String, papel: pdf::Papel) -> Result<String, String> {
    let janela = app.get_webview_window("main").ok_or("o sistema não respondeu")?;
    let p = arquivos::destino_pdf(&PathBuf::from(destino));
    arquivos::trocar_pronto(&p, |ao_lado| pdf::imprimir(&janela, ao_lado, papel))?;
    let nome = p.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    *ultimo.0.lock().unwrap() = Some(p);
    Ok(nome)
}
/// Mostra o último PDF gravado no programa que a pessoa usa para isso.
#[tauri::command(async)]
fn abrir_pdf(ultimo: State<UltimoPdf>) -> Result<(), String> {
    let p = ultimo.0.lock().unwrap().clone().ok_or("nenhum PDF gravado")?;
    tauri_plugin_opener::open_path(p, None::<&str>).map_err(|e| e.to_string())
}
#[tauri::command(async)]
fn mover(raiz: State<Raiz>, base: String, de: String, para: String) -> Result<(), String> {
    let r = raiz.pega()?;
    if r.to_string_lossy() != base { return Err("outra pasta".into()); }
    arquivos::mover(&r, &de, &para)
}
/// Manda para a Lixeira. Sem ela, só apaga se a pessoa já disse que pode ser de vez.
#[tauri::command(async)]
fn apagar(janela: tauri::WebviewWindow, raiz: State<Raiz>, base: String, p: String, de_vez: bool) -> Result<(), String> {
    let r = raiz.pega()?;
    if r.to_string_lossy() != base { return Err("outra pasta".into()); }
    if de_vez { return arquivos::apagar(&r, &p, arquivos::apagar_de_vez); }
    #[cfg(windows)]
    let dona = janela.hwnd().map(|h| h.0 as isize).unwrap_or(0);
    #[cfg(not(windows))]
    let dona = { let _ = janela; 0 };
    arquivos::apagar(&r, &p, |x| lixeira::mandar(x, dona))
}
/// A interface avisa em que idioma está, com os textos dele. Só o Mac usa, na barra de menus.
#[tauri::command]
#[allow(unused_variables)]
fn idioma(app: AppHandle, textos: std::collections::HashMap<String, String>) {
    #[cfg(target_os = "macos")]
    if let Ok(m) = mac::menu(&app, &textos) {
        let _ = app.set_menu(m);
    }
}
/// Arquivo ou pasta pedido de fora: ao abrir o app, como em "Abrir com", ou pelo Finder com ele já aberto.
#[derive(Default)]
struct Pedido(Mutex<Option<PathBuf>>);
#[tauri::command]
fn pedido(p: State<Pedido>) -> Option<String> {
    p.0.lock().unwrap().take().map(|p| p.to_string_lossy().into_owned())
}

fn main() {
    #[cfg(target_os = "macos")]
    mac::digitacao();
    let b = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .manage(Raiz::default())
        .manage(UltimoPdf::default())
        .manage(Pedido(Mutex::new(std::env::args_os().skip(1).map(PathBuf::from).find(|p| p.exists()))))
        .invoke_handler(tauri::generate_handler![escolher, abrir, listar, ler, gravar, gravar_imagem, criar_pasta, mover, apagar, exportar_pdf, abrir_pdf, pedido, idioma]);
    #[cfg(target_os = "macos")]
    let b = b.menu(|a| mac::menu(a, &Default::default())).on_menu_event(mac::escolha);
    #[cfg(all(target_os = "macos", feature = "teste"))]
    let b = b.setup(|app| {
        teste_mac::liga(app.handle().clone());
        Ok(())
    });
    b.build(tauri::generate_context!()).expect("erro ao abrir o Lauda").run(|_app, _e| {
        #[cfg(target_os = "macos")]
        if let tauri::RunEvent::Opened { urls } = _e {
            use tauri::Emitter;
            if let Some(p) = urls.iter().find_map(|u| u.to_file_path().ok()) {
                *_app.state::<Pedido>().0.lock().unwrap() = Some(p);
                let _ = _app.emit("pedido", ());
            }
        }
    });
}
