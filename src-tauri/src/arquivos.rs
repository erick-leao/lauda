//! Leitura e gravação dos arquivos. Tudo passa por aqui e nada sai da pasta aberta.
use serde::Serialize;
use std::fs;
use std::io::Write;
use std::path::{Component, Path, PathBuf};
use std::time::UNIX_EPOCH;

const MAX_DOCS: usize = 4000;
const MAX_ITENS: usize = 60_000;
const MAX_BYTES: u64 = 8 * 1024 * 1024;

#[derive(Serialize, Clone, Debug)]
pub struct Doc {
    pub p: String,
    pub m: String,
    pub mt: String,
    /// Só leitura: o arquivo não está em UTF-8 e gravar mudaria o que está nele.
    pub ro: bool,
}
#[derive(Serialize, Clone, Debug)]
pub struct Item {
    pub p: String,
    pub mt: String,
}
#[derive(Serialize, Default, Clone, Debug)]
pub struct Lista {
    pub docs: Vec<Item>,
    pub imagens: Vec<String>,
    pub vazias: Vec<String>,
    pub cortado: bool,
}

pub fn eh_md(n: &str) -> bool {
    let n = n.to_lowercase();
    n.ends_with(".md") || n.ends_with(".markdown")
}
fn eh_imagem(n: &str) -> bool {
    let n = n.to_lowercase();
    [".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".avif"].iter().any(|x| n.ends_with(x))
}
pub fn hora(p: &Path) -> String {
    fs::metadata(p)
        .and_then(|m| m.modified())
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_nanos().to_string())
        .unwrap_or_default()
}

/// Lista a pasta sem entrar em pastas ocultas, node_modules nem atalhos.
pub fn listar(raiz: &Path) -> Lista {
    let mut r = Lista::default();
    let mut itens = 0;
    // devolve true quando a pasta não tem nenhum arquivo dentro
    fn anda(d: &Path, pre: &str, r: &mut Lista, itens: &mut usize) -> bool {
        let Ok(l) = fs::read_dir(d) else { return false };
        let mut vazia = true;
        for e in l.flatten() {
            *itens += 1;
            if *itens > MAX_ITENS || r.docs.len() >= MAX_DOCS {
                r.cortado = true;
                return false;
            }
            let nome = e.file_name().to_string_lossy().into_owned();
            let Ok(t) = e.file_type() else { continue };
            if nome.starts_with('.') || nome == "node_modules" {
                vazia = false;
                continue;
            }
            let p = format!("{pre}{nome}");
            if t.is_dir() {
                if anda(&e.path(), &format!("{p}/"), r, itens) {
                    r.vazias.push(p);
                } else {
                    vazia = false;
                }
                continue;
            }
            vazia = false;
            if t.is_file() && eh_md(&nome) {
                r.docs.push(Item { mt: hora(&e.path()), p });
            } else if t.is_file() && eh_imagem(&nome) {
                r.imagens.push(p);
            }
        }
        vazia
    }
    anda(raiz, "", &mut r, &mut itens);
    r
}

/// Transforma o caminho pedido pela interface em um caminho real, sem deixar sair da raiz.
pub fn dentro(raiz: &Path, rel: &str) -> Result<PathBuf, String> {
    let r = Path::new(rel);
    if rel.is_empty() || rel.contains('\0') || !r.components().all(|c| matches!(c, Component::Normal(_))) {
        return Err("caminho inválido".into());
    }
    let raiz = raiz.canonicalize().map_err(|e| e.to_string())?;
    let alvo = raiz.join(r);
    let mut a: &Path = &alvo;
    // o pedaço que já existe precisa continuar dentro da raiz, mesmo passando por atalhos
    loop {
        if a.symlink_metadata().is_ok() {
            let c = a.canonicalize().map_err(|e| e.to_string())?;
            if !c.starts_with(&raiz) {
                return Err("fora da pasta aberta".into());
            }
            return Ok(if a == alvo { c } else { c.join(alvo.strip_prefix(a).unwrap()) });
        }
        a = a.parent().ok_or("caminho inválido")?;
    }
}

pub fn ler(raiz: &Path, rel: &str) -> Result<Doc, String> {
    let p = dentro(raiz, rel)?;
    if fs::metadata(&p).map_err(|e| e.to_string())?.len() > MAX_BYTES {
        return Err("grande demais".into());
    }
    let mt = hora(&p);
    let b = fs::read(&p).map_err(|e| e.to_string())?;
    let (m, ro) = match String::from_utf8(b) {
        Ok(s) => (s, false),
        Err(e) => (e.into_bytes().iter().map(|&c| c as char).collect(), true),
    };
    Ok(Doc { p: rel.into(), m, mt, ro })
}

/// Grava em um arquivo ao lado e só então troca, para nunca deixar um arquivo pela metade.
/// `visto` é a hora do arquivo quando o Lauda leu; se mudou desde então, não grava por cima.
pub fn gravar(raiz: &Path, rel: &str, dados: &[u8], visto: Option<&str>) -> Result<String, String> {
    let p = dentro(raiz, rel)?;
    match visto {
        None if p.exists() => return Err("existe".into()),
        Some(v) if !p.exists() || hora(&p) != v => return Err("mudou".into()),
        _ => {}
    }
    let pasta = p.parent().ok_or("caminho inválido")?;
    fs::create_dir_all(pasta).map_err(|e| e.to_string())?;
    let nome = p.file_name().ok_or("caminho inválido")?.to_string_lossy().into_owned();
    let tmp = pasta.join(format!(".{nome}.{}.lauda", std::process::id()));
    let feito = (|| -> std::io::Result<()> {
        let mut f = fs::File::create(&tmp)?;
        f.write_all(dados)?;
        f.sync_all()?;
        if let Ok(m) = fs::metadata(&p) {
            fs::set_permissions(&tmp, m.permissions())?;
        }
        fs::rename(&tmp, &p)
    })();
    if let Err(e) = feito {
        let _ = fs::remove_file(&tmp);
        return Err(e.to_string());
    }
    Ok(hora(&p))
}

#[cfg(test)]
mod testes {
    use super::*;
    fn pasta(n: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("lauda-{}-{n}", std::process::id()));
        let _ = fs::remove_dir_all(&d);
        fs::create_dir_all(&d).unwrap();
        d
    }
    #[test]
    fn nao_sai_da_pasta() {
        let d = pasta("fora");
        fs::create_dir_all(d.join("a")).unwrap();
        for x in ["../x.md", "/etc/passwd", "a/../../x.md", "", "./x.md"] {
            assert!(dentro(&d.join("a"), x).is_err(), "{x}");
        }
        assert!(dentro(&d.join("a"), "novo/dia 1.md").is_ok());
    }
    #[cfg(unix)]
    #[test]
    fn atalho_para_fora_e_recusado() {
        let d = pasta("atalho");
        fs::create_dir_all(d.join("a")).unwrap();
        fs::write(d.join("segredo.md"), "x").unwrap();
        std::os::unix::fs::symlink(&d, d.join("a/sai")).unwrap();
        assert!(gravar(&d.join("a"), "sai/segredo.md", b"y", None).is_err());
        assert!(gravar(&d.join("a"), "sai/novo.md", b"y", None).is_err());
        assert_eq!(fs::read_to_string(d.join("segredo.md")).unwrap(), "x");
    }
    #[test]
    fn grava_e_percebe_mudanca_de_fora() {
        let d = pasta("grava");
        let t = gravar(&d, "Notas/a.md", b"um\r\n", None).unwrap();
        assert_eq!(gravar(&d, "Notas/a.md", b"dois", None).unwrap_err(), "existe");
        let t2 = gravar(&d, "Notas/a.md", b"dois", Some(&t)).unwrap();
        std::thread::sleep(std::time::Duration::from_millis(20));
        fs::write(d.join("Notas/a.md"), "de fora").unwrap();
        assert_eq!(gravar(&d, "Notas/a.md", b"tres", Some(&t2)).unwrap_err(), "mudou");
        assert_eq!(fs::read_to_string(d.join("Notas/a.md")).unwrap(), "de fora");
        assert_eq!(fs::read_dir(d.join("Notas")).unwrap().count(), 1);
    }
    #[test]
    fn lista_e_le() {
        let d = pasta("lista");
        for (p, c) in [("a.md", "x"), ("b/c.MARKDOWN", "y"), ("b/i.PNG", ""), (".git/z.md", ""), ("node_modules/q.md", ""), ("txt/n.txt", "")] {
            fs::create_dir_all(d.join(p).parent().unwrap()).unwrap();
            fs::write(d.join(p), c).unwrap();
        }
        fs::create_dir_all(d.join("vazia")).unwrap();
        let l = listar(&d);
        let mut n: Vec<_> = l.docs.iter().map(|x| x.p.clone()).collect();
        n.sort();
        assert_eq!(n, ["a.md", "b/c.MARKDOWN"]);
        assert_eq!((l.imagens, l.vazias), (vec!["b/i.PNG".to_string()], vec!["vazia".to_string()]));
        fs::write(d.join("l1.md"), [b'a', 0xe7, b'a']).unwrap();
        let x = ler(&d, "l1.md").unwrap();
        assert!(x.ro && x.m == "aça");
    }
}
