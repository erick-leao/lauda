//! O que é próprio do Mac: a barra de menus, os atalhos dela e os ajustes de digitação.
use std::collections::HashMap;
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

/// A barra de menus no idioma do app. `textos` traz as traduções; o que faltar sai em português.
pub fn menu(app: &AppHandle, textos: &HashMap<String, String>) -> tauri::Result<Menu<Wry>> {
    let t = |s: &str| textos.get(s).cloned().unwrap_or_else(|| s.to_string());
    let it = |id: &str, nome: String, k: &str| {
        let b = MenuItemBuilder::with_id(id, nome);
        if k.is_empty() { b.build(app) } else { b.accelerator(k).build(app) }
    };
    let sobre = AboutMetadataBuilder::new().name(Some("Lauda")).version(Some(app.package_info().version.to_string())).build();
    let lauda = SubmenuBuilder::new(app, "Lauda")
        .about_with_text(t("Sobre o Lauda"), Some(sobre))
        .separator()
        .services_with_text(t("Serviços"))
        .separator()
        .hide_with_text(t("Ocultar o Lauda"))
        .hide_others_with_text(t("Ocultar os Outros"))
        .show_all_with_text(t("Mostrar Tudo"))
        .separator()
        // passa pela janela, para salvar o que faltar antes de sair
        .item(&it("sair", t("Encerrar o Lauda"), "Cmd+Q")?)
        .build()?;
    let arquivo = SubmenuBuilder::new(app, t("Arquivo"))
        .item(&it("novo", t("Novo Documento"), "Cmd+N")?)
        .item(&it("pasta", t("Abrir Pasta…"), "Cmd+O")?)
        .item(&it("arquivo", t("Abrir Arquivo…"), "Cmd+Shift+O")?)
        .separator()
        .item(&it("salvar", t("Salvar"), "Cmd+S")?)
        .item(&it("pdf", t("Exportar PDF…"), "Cmd+P")?)
        .separator()
        .close_window_with_text(t("Fechar Janela"))
        .build()?;
    let editar = SubmenuBuilder::new(app, t("Editar"))
        .item(&it("desfazer", t("Desfazer"), "Cmd+Z")?)
        .item(&it("refazer", t("Refazer"), "Cmd+Shift+Z")?)
        .separator()
        .cut_with_text(t("Cortar"))
        .copy_with_text(t("Copiar"))
        .paste_with_text(t("Colar"))
        .select_all_with_text(t("Selecionar Tudo"))
        .separator()
        .item(&it("buscar", t("Buscar…"), "Cmd+K")?)
        .build()?;
    let ver = SubmenuBuilder::new(app, t("Visualizar"))
        .item(&it("inicio", t("Tela Inicial"), "")?)
        .separator()
        .fullscreen_with_text(t("Tela Cheia"))
        .build()?;
    let janela = SubmenuBuilder::with_id(app, WINDOW_SUBMENU_ID, t("Janela"))
        .minimize_with_text(t("Minimizar"))
        .maximize_with_text(t("Zoom"))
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
