//! Só para os testes (feature "teste", nunca nas versões que saem): deixa os testes usarem o teclado e o mouse do
//! app no Mac, onde não existe WebDriver para o WKWebView. Os eventos são os mesmos que o sistema manda para a janela.
use objc2::{msg_send, runtime::AnyObject, MainThreadMarker};
use objc2_app_kit::{NSApplication, NSEvent, NSEventModifierFlags, NSEventType, NSScreen, NSWindow, NSWindowButton};
use objc2_foundation::{NSPoint, NSProcessInfo, NSRange, NSString};
use serde_json::{json, Value};
use std::io::{BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::mpsc::channel;
use std::time::Duration;
use tauri::{AppHandle, Manager};

// O cursor de verdade precisa estar no mesmo lugar, ou o sistema avisa a página que o mouse saiu dela.
#[link(name = "CoreGraphics", kind = "framework")]
extern "C" { fn CGWarpMouseCursorPosition(p: NSPoint) -> i32; }

pub fn liga(app: AppHandle) {
    let Some(porta) = std::env::var("LAUDA_TESTE").ok().and_then(|p| p.parse::<u16>().ok()) else { return };
    let l = TcpListener::bind(("127.0.0.1", porta)).expect("porta de teste ocupada");
    std::thread::spawn(move || l.incoming().flatten().for_each(|c| { let _ = atende(&app, c); }));
}

fn atende(app: &AppHandle, c: TcpStream) -> std::io::Result<()> {
    let mut r = BufReader::new(c.try_clone()?);
    let (mut linha, mut tam) = (String::new(), 0);
    loop {
        linha.clear();
        if r.read_line(&mut linha)? <= 2 { break; }
        if let Some(n) = linha.to_lowercase().strip_prefix("content-length:") { tam = n.trim().parse().unwrap_or(0); }
    }
    let mut b = vec![0; tam];
    r.read_exact(&mut b)?;
    let p: Value = serde_json::from_slice(&b).unwrap_or(Value::Null);
    let v = if let Some(js) = p["js"].as_str() { avalia(app, js) } else { na_janela(app, p) };
    let s = v.to_string();
    let mut c = c;
    write!(c, "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{s}", s.len())
}

fn avalia(app: &AppHandle, js: &str) -> Value {
    let (tx, rx) = channel();
    let Some(j) = app.get_webview_window("main") else { return json!({ "erro": "sem janela" }) };
    let _ = j.eval_with_callback(js, move |r| { let _ = tx.send(r); });
    match rx.recv_timeout(Duration::from_secs(20)) {
        Ok(r) => serde_json::from_str(&r).unwrap_or(Value::Null),
        Err(_) => json!({ "erro": "a página não respondeu" }),
    }
}

fn na_janela(app: &AppHandle, p: Value) -> Value {
    let (tx, rx) = channel();
    let a = app.clone();
    let _ = app.run_on_main_thread(move || { let _ = tx.send(faz(&a, &p)); });
    rx.recv_timeout(Duration::from_secs(20)).unwrap_or_else(|_| json!({ "erro": "a janela não respondeu" }))
}

fn faz(app: &AppHandle, p: &Value) -> Value {
    let mtm = MainThreadMarker::new().unwrap();
    let ns = NSApplication::sharedApplication(mtm);
    let Some(j) = app.get_webview_window("main") else { return json!({ "erro": "sem janela" }) };
    // SAFETY: a janela vive enquanto o app está aberto e só é usada aqui, na linha principal.
    let w: &NSWindow = unsafe { &*(j.ns_window().unwrap() as *const NSWindow) };
    let alto = w.contentView().unwrap().frame().size.height;
    let (tx, rx) = channel();
    let _ = j.with_webview(move |v| { let _ = tx.send(v.inner() as usize); }); // já estamos na linha principal, então roda na hora
    let Ok(pagina) = rx.recv_timeout(Duration::from_secs(5)).map(|p| p as *mut AnyObject) else { return json!({ "erro": "sem página" }) };
    let n = |k: &str| p[k].as_f64().unwrap_or(0.0);
    let agora = NSProcessInfo::processInfo().systemUptime();
    let mods = NSEventModifierFlags(p["mods"].as_u64().unwrap_or(0) as usize);
    match p["faz"].as_str().unwrap_or("") {
        "frente" => {
            #[allow(deprecated)]
            ns.activateIgnoringOtherApps(true);
            w.makeKeyAndOrderFront(None);
        }
        "mouse" => {
            let t = match p["tipo"].as_str().unwrap_or("") {
                "desce" => NSEventType::LeftMouseDown,
                "sobe" => NSEventType::LeftMouseUp,
                "arrasta" => NSEventType::LeftMouseDragged,
                _ => NSEventType::MouseMoved,
            };
            let onde = NSPoint::new(n("x"), alto - n("y"));
            let (f, tela) = (w.frame(), NSScreen::screens(mtm).objectAtIndex(0).frame());
            // SAFETY: função simples do sistema, só recebe um ponto.
            unsafe { CGWarpMouseCursorPosition(NSPoint::new(f.origin.x + n("x"), tela.size.height - f.origin.y - f.size.height + n("y"))) };
            let e = NSEvent::mouseEventWithType_location_modifierFlags_timestamp_windowNumber_context_eventNumber_clickCount_pressure(
                t, onde, mods, agora, w.windowNumber(), None, 0, 1, if t == NSEventType::LeftMouseDown { 1.0 } else { 0.0 });
            let Some(e) = e else { return json!({ "erro": "evento" }) };
            if t == NSEventType::MouseMoved {
                // o movimento chega pela área que o WKWebView acompanha, não pela fila da janela
                // SAFETY: `pagina` é o WKWebView da janela, vivo durante a chamada.
                let _: () = unsafe { msg_send![pagina, mouseMoved: &*e] };
            } else {
                ns.sendEvent(&e);
            }
        }
        "tecla" => {
            let (c, k) = (NSString::from_str(p["car"].as_str().unwrap_or("")), n("cod") as u16);
            for t in [NSEventType::KeyDown, NSEventType::KeyUp] {
                let e = NSEvent::keyEventWithType_location_modifierFlags_timestamp_windowNumber_context_characters_charactersIgnoringModifiers_isARepeat_keyCode(
                    t, NSPoint::new(0.0, 0.0), mods, agora, w.windowNumber(), None, &c, &c, false, k);
                if let Some(e) = e { ns.sendEvent(&e); }
            }
        }
        // letras com acento chegam assim, já prontas, do método de entrada do teclado
        "texto" => {
            let s = NSString::from_str(p["t"].as_str().unwrap_or(""));
            let fim = NSRange::new(isize::MAX as usize, 0);
            // SAFETY: o WKWebView segue NSTextInputClient, que tem este método.
            let _: () = unsafe { msg_send![pagina, insertText: &*s, replacementRange: fim] };
        }
        "menu" => {
            let m = ns.mainMenu().unwrap();
            let mut r = vec![];
            for i in 0..m.numberOfItems() {
                let s = m.itemAtIndex(i).unwrap().submenu().unwrap();
                s.update();
                let l: Vec<String> = (0..s.numberOfItems()).map(|k| s.itemAtIndex(k).unwrap().title().to_string()).collect();
                if let Some(k) = p["item"].as_str().and_then(|t| l.iter().position(|x| x == t)) { s.performActionForItemAtIndex(k as isize); }
                r.push(json!([s.title().to_string(), l]));
            }
            return json!({ "menus": r });
        }
        "sair" => std::process::exit(0),
        _ => {}
    }
    let botoes: Vec<Value> = [NSWindowButton::CloseButton, NSWindowButton::MiniaturizeButton, NSWindowButton::ZoomButton].into_iter().filter_map(|b| {
        let b = w.standardWindowButton(b)?;
        let f = b.convertRect_toView(b.bounds(), None);
        Some(json!([f.origin.x, alto - f.origin.y - f.size.height, f.size.width, f.size.height]))
    }).collect();
    let (f, tela) = (w.frame(), NSScreen::screens(mtm).objectAtIndex(0).frame());
    json!({ "num": w.windowNumber(), "canto": [f.origin.x, tela.size.height - f.origin.y - f.size.height], "chave": w.isKeyWindow(), "ativo": ns.isActive(), "foco": w.firstResponder().map(|r| r.class().name().to_string_lossy().into_owned()), "janelas": ns.windows().iter().map(|j| json!([j.class().name().to_string_lossy(), j.title().to_string(), j.isVisible(), j.isKeyWindow()])).collect::<Vec<_>>(), "botoes": botoes })
}
