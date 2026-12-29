//! A Lixeira de cada sistema. O que não couber nela não é apagado aqui: quem pediu decide se apaga de vez.
use std::path::Path;

#[cfg(target_os = "linux")]
pub fn mandar(p: &Path, _janela: isize) -> Result<(), String> {
    use gio::prelude::FileExt;
    gio::File::for_path(p).trash(gio::Cancellable::NONE).map_err(|_| "sem lixeira".into())
}

#[cfg(target_os = "macos")]
pub fn mandar(p: &Path, _janela: isize) -> Result<(), String> {
    use objc2_foundation::{NSFileManager, NSString, NSURL};
    let url = NSURL::fileURLWithPath(&NSString::from_str(&p.to_string_lossy()));
    NSFileManager::defaultManager().trashItemAtURL_resultingItemURL_error(&url, None).map_err(|_| "sem lixeira".into())
}

/// Num lugar sem Lixeira, como uma pasta da rede, é o próprio Windows que pergunta se pode apagar de vez.
#[cfg(windows)]
pub fn mandar(p: &Path, janela: isize) -> Result<(), String> {
    use std::os::windows::ffi::OsStrExt;
    use windows::{core::PCWSTR, Win32::{Foundation::HWND, UI::Shell::*}};
    // a lista de caminhos termina com um zero a mais, e o Shell não entende os que começam com \\?\
    let lista: Vec<u16> = dunce::simplified(p).as_os_str().encode_wide().chain([0, 0]).collect();
    let mut pedido = SHFILEOPSTRUCTW {
        hwnd: HWND(janela as *mut _),
        wFunc: FO_DELETE,
        pFrom: PCWSTR(lista.as_ptr()),
        fFlags: (FOF_ALLOWUNDO | FOF_NOCONFIRMATION | FOF_WANTNUKEWARNING | FOF_SILENT).0 as u16,
        ..Default::default()
    };
    // SAFETY: a lista vive até a chamada voltar e termina com dois zeros, como a função pede.
    let codigo = unsafe { SHFileOperationW(&mut pedido) };
    if pedido.fAnyOperationsAborted.as_bool() {
        return Err("cancelado".into());
    }
    if codigo != 0 { Err("o Windows não deixou apagar".into()) } else { Ok(()) }
}
