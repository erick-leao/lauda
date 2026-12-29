//! O documento em PDF. A interface deixa a folha pronta na página, e o motor da própria janela a desenha no arquivo,
//! sem mostrar a janela de impressão. Cada sistema tem o seu motor, e cada motor, o seu jeito de imprimir.
use serde::Deserialize;
use std::path::Path;
use std::sync::mpsc::{channel, Sender};
use std::time::Duration;
use tauri::WebviewWindow;

/// O papel e as margens, em milímetros.
#[derive(Deserialize, Clone, Copy)]
pub struct Papel {
    largura: f64,
    altura: f64,
    /// a margem de cima e a de baixo
    topo: f64,
    /// a margem dos dois lados
    lado: f64,
}

type Resposta = Sender<Result<(), String>>;

/// Desenha a página no arquivo e só volta quando ele está pronto. Não pode ser chamada na linha principal.
pub fn imprimir(janela: &WebviewWindow, arquivo: &Path, papel: Papel) -> Result<(), String> {
    let (tx, rx) = channel();
    let arquivo = arquivo.to_path_buf();
    janela
        .with_webview(move |pagina| {
            if let Err(e) = motor::imprimir(pagina, &arquivo, papel, tx.clone()) { let _ = tx.send(Err(e)); }
        })
        .map_err(|e| e.to_string())?;
    rx.recv_timeout(Duration::from_secs(180)).unwrap_or_else(|_| Err("o sistema não respondeu".into()))
}

/// WebKitGTK: a impressora que o GTK oferece para gravar em arquivo.
#[cfg(target_os = "linux")]
mod motor {
    use super::{Papel, Path, Resposta};
    use gtk::{glib, PageSetup, PaperSize, PrintSettings, Unit};
    use tauri::webview::PlatformWebview;
    use webkit2gtk::{PrintOperation, PrintOperationExt};

    pub fn imprimir(pagina: PlatformWebview, arquivo: &Path, papel: Papel, fim: Resposta) -> Result<(), String> {
        let destino = glib::filename_to_uri(arquivo, None).map_err(|e| e.to_string())?;
        let ajustes = PrintSettings::new();
        // o WebKit procura a impressora pelo nome, e o GTK o traduz para o idioma do sistema
        ajustes.set_printer(&glib::dgettext(Some("gtk30"), "Print to File"));
        ajustes.set("output-uri", Some(&destino));
        ajustes.set("output-file-format", Some("pdf"));
        let folha = PageSetup::new();
        folha.set_paper_size(&PaperSize::new_custom("lauda", "Lauda", papel.largura, papel.altura, Unit::Mm));
        folha.set_top_margin(papel.topo, Unit::Mm);
        folha.set_bottom_margin(papel.topo, Unit::Mm);
        folha.set_left_margin(papel.lado, Unit::Mm);
        folha.set_right_margin(papel.lado, Unit::Mm);

        let impressao = PrintOperation::new(&pagina.inner());
        impressao.set_print_settings(&ajustes);
        impressao.set_page_setup(&folha);
        // quando falha, o WebKit avisa a falha e depois o fim: vale o primeiro aviso
        let falha = fim.clone();
        impressao.connect_failed(move |_, e| { let _ = falha.send(Err(e.to_string())); });
        impressao.connect_finished(move |_| { let _ = fim.send(Ok(())); });
        impressao.print();
        Ok(())
    }
}

/// WebView2: grava em PDF por conta própria. As medidas são em polegadas.
#[cfg(windows)]
mod motor {
    use super::{Papel, Path, Resposta};
    use tauri::webview::PlatformWebview;
    use webview2_com::Microsoft::Web::WebView2::Win32::{ICoreWebView2Environment6, ICoreWebView2_7};
    use webview2_com::PrintToPdfCompletedHandler;
    use windows_core::{Interface, HSTRING};

    pub fn imprimir(pagina: PlatformWebview, arquivo: &Path, papel: Papel, fim: Resposta) -> Result<(), String> {
        let pol = |mm: f64| mm / 25.4;
        // SAFETY: with_webview chama na linha principal, com a página viva; os objetos contam as próprias referências.
        let feito = || -> windows_core::Result<()> {
            unsafe {
                let ajustes = pagina.environment().cast::<ICoreWebView2Environment6>()?.CreatePrintSettings()?;
                ajustes.SetPageWidth(pol(papel.largura))?;
                ajustes.SetPageHeight(pol(papel.altura))?;
                ajustes.SetMarginTop(pol(papel.topo))?;
                ajustes.SetMarginBottom(pol(papel.topo))?;
                ajustes.SetMarginLeft(pol(papel.lado))?;
                ajustes.SetMarginRight(pol(papel.lado))?;
                ajustes.SetShouldPrintBackgrounds(true)?;
                let pronto = PrintToPdfCompletedHandler::create(Box::new(move |r, gravou| {
                    let _ = fim.send(match r {
                        Err(e) => Err(e.message()),
                        Ok(()) if !gravou => Err("o arquivo não pôde ser gravado".into()),
                        Ok(()) => Ok(()),
                    });
                    Ok(())
                }));
                pagina.controller().CoreWebView2()?.cast::<ICoreWebView2_7>()?.PrintToPdf(&HSTRING::from(arquivo), &ajustes, &pronto)
            }
        };
        feito().map_err(|e| e.message())
    }
}

/// WKWebView: uma impressão comum, mandada para um arquivo. As medidas são em pontos.
#[cfg(target_os = "macos")]
mod motor {
    use super::{Papel, Path, Resposta};
    use objc2::rc::Retained;
    use objc2::runtime::{AnyObject, Bool, ProtocolObject};
    use objc2::{define_class, msg_send, sel, AnyThread, DefinedClass};
    use objc2_app_kit::{NSPrintInfo, NSPrintJobSavingURL, NSPrintOperation, NSPrintSaveJob, NSWindow};
    use objc2_foundation::{NSCopying, NSObject, NSPoint, NSRect, NSSize, NSString, NSURL};
    use objc2_web_kit::WKWebView;
    use std::ffi::c_void;
    use tauri::webview::PlatformWebview;

    define_class!(
        /// Quem o sistema avisa quando a impressão termina.
        #[unsafe(super(NSObject))]
        #[ivars = Resposta]
        struct Aviso;

        impl Aviso {
            #[unsafe(method(terminou:certo:contexto:))]
            fn terminou(&self, _impressao: &NSPrintOperation, certo: Bool, contexto: *mut c_void) {
                let _ = self.ivars().send(if certo.as_bool() { Ok(()) } else { Err("o arquivo não pôde ser gravado".into()) });
                // SAFETY: o contexto é este mesmo objeto, guardado em imprimir() até a impressão acabar.
                drop(unsafe { Retained::from_raw(contexto.cast::<Aviso>()) });
            }
        }
    );

    impl Aviso {
        fn novo(fim: Resposta) -> Retained<Self> {
            let a = Self::alloc().set_ivars(fim);
            // SAFETY: init de NSObject, sem nada de especial.
            unsafe { msg_send![super(a), init] }
        }
    }

    pub fn imprimir(pagina: PlatformWebview, arquivo: &Path, papel: Papel, fim: Resposta) -> Result<(), String> {
        let pt = |mm: f64| mm / 25.4 * 72.0;
        let tamanho = NSSize::new(pt(papel.largura), pt(papel.altura));
        let destino = NSURL::fileURLWithPath(&NSString::from_str(&arquivo.to_string_lossy()));
        // SAFETY: with_webview chama na linha principal, com a página e a janela vivas.
        let (web, janela) = unsafe { (&*pagina.inner().cast::<WKWebView>(), &*pagina.ns_window().cast::<NSWindow>()) };
        let ajustes = NSPrintInfo::sharedPrintInfo().copy();
        ajustes.setPaperSize(tamanho);
        ajustes.setTopMargin(pt(papel.topo));
        ajustes.setBottomMargin(pt(papel.topo));
        ajustes.setLeftMargin(pt(papel.lado));
        ajustes.setRightMargin(pt(papel.lado));
        ajustes.setHorizontallyCentered(false);
        ajustes.setVerticallyCentered(false);
        // SAFETY: a chave pede um NSURL; e o aviso fica vivo, no contexto, até a impressão acabar.
        unsafe {
            ajustes.setJobDisposition(NSPrintSaveJob);
            let valor: &AnyObject = &destino;
            ajustes.dictionary().setObject_forKey(valor, ProtocolObject::from_ref(NSPrintJobSavingURL));
            let impressao = web.printOperationWithPrintInfo(&ajustes);
            impressao.setShowsPrintPanel(false);
            impressao.setShowsProgressPanel(false);
            // sem um tamanho, a impressão do WebKit sai em branco ou derruba o app
            if let Some(v) = impressao.view() { v.setFrame(NSRect::new(NSPoint::new(0.0, 0.0), tamanho)); }
            let aviso = Aviso::novo(fim);
            let quem: *mut Aviso = Retained::into_raw(aviso);
            // runOperation, que espera ali mesmo, grava páginas em branco: o WebKit desenha em outro processo
            impressao.runOperationModalForWindow_delegate_didRunSelector_contextInfo(
                janela, Some(&*quem.cast::<AnyObject>()), Some(sel!(terminou:certo:contexto:)), quem.cast());
        }
        Ok(())
    }
}
