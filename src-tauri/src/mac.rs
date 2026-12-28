//! O que é próprio do Mac: a barra de menus, os atalhos dela e os ajustes de digitação.
use tauri::menu::{AboutMetadataBuilder, Menu, MenuEvent, MenuItemBuilder, SubmenuBuilder, WINDOW_SUBMENU_ID};
use tauri::{AppHandle, Emitter, Manager, Wry};

/// Sem isto o macOS troca `--` por travessão e as aspas retas por curvas, e o Markdown digitado deixa de valer.
pub fn digitacao() {
    use objc2::{msg_send, runtime::AnyObject};
    use objc2_foundation::{ns_string, NSDictionary, NSNumber, NSUserDefaults};
    let nao = NSNumber::new_bool(false);
    let d = NSDictionary::from_slices(
        &[ns_string!("WebAutomaticDashSubstitutionEnabled"), ns_string!("WebAutomaticQuoteSubstitutionEnabled")],
        &[&*nao, &*nao],
    );
    let p: &AnyObject = &d;
    // SAFETY: o dicionário tem textos como chave e números como valor, como registerDefaults: pede.
    let _: () = unsafe { msg_send![&NSUserDefaults::standardUserDefaults(), registerDefaults: p] };
}

pub fn menu(app: &AppHandle) -> tauri::Result<Menu<Wry>> {
    let it = |id: &str, t: &str, k: &str| {
        let b = MenuItemBuilder::with_id(id, t);
        if k.is_empty() { b.build(app) } else { b.accelerator(k).build(app) }
    };
    let sobre = AboutMetadataBuilder::new().name(Some("Lauda")).version(Some(app.package_info().version.to_string())).build();
    let lauda = SubmenuBuilder::new(app, "Lauda")
        .about_with_text("Sobre o Lauda", Some(sobre))
        .separator()
        .services_with_text("Serviços")
        .separator()
        .hide_with_text("Ocultar o Lauda")
        .hide_others_with_text("Ocultar os Outros")
        .show_all_with_text("Mostrar Tudo")
        .separator()
        // passa pela janela, para salvar o que faltar antes de sair
        .item(&it("sair", "Encerrar o Lauda", "Cmd+Q")?)
        .build()?;
    let arquivo = SubmenuBuilder::new(app, "Arquivo")
        .item(&it("novo", "Novo Documento", "Cmd+N")?)
        .item(&it("pasta", "Abrir Pasta…", "Cmd+O")?)
        .item(&it("arquivo", "Abrir Arquivo…", "Cmd+Shift+O")?)
        .separator()
        .item(&it("salvar", "Salvar", "Cmd+S")?)
        .separator()
        .close_window_with_text("Fechar Janela")
        .build()?;
    let editar = SubmenuBuilder::new(app, "Editar")
        .item(&it("desfazer", "Desfazer", "Cmd+Z")?)
        .item(&it("refazer", "Refazer", "Cmd+Shift+Z")?)
        .separator()
        .cut_with_text("Cortar")
        .copy_with_text("Copiar")
        .paste_with_text("Colar")
        .select_all_with_text("Selecionar Tudo")
        .separator()
        .item(&it("buscar", "Buscar…", "Cmd+K")?)
        .build()?;
    let ver = SubmenuBuilder::new(app, "Visualizar")
        .item(&it("inicio", "Tela Inicial", "")?)
        .separator()
        .fullscreen_with_text("Tela Cheia")
        .build()?;
    let janela = SubmenuBuilder::with_id(app, WINDOW_SUBMENU_ID, "Janela")
        .minimize_with_text("Minimizar")
        .maximize_with_text("Zoom")
        .build()?;
    Menu::with_items(app, &[&lauda, &arquivo, &editar, &ver, &janela])
}

pub fn escolha(app: &AppHandle, e: MenuEvent) {
    let id = e.id().as_ref();
    if id == "sair" {
        match app.get_webview_window("main") {
            Some(j) => { let _ = j.close(); }
            None => app.exit(0),
        }
    } else {
        let _ = app.emit("menu", id);
    }
}
