//! Leitura e gravação dos arquivos. Tudo passa por aqui e nada sai da pasta aberta.
use serde::Serialize;
use std::fs;
use std::io::{Read, Write};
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

/// O caminho escolhido, sempre com .pdf no fim. Se faltava, a janela do sistema não perguntou se podia trocar o que já
/// existe com o nome completo: nesse caso o PDF ganha um número.
pub fn destino_pdf(escolhido: &Path) -> PathBuf {
    if escolhido.extension().is_some_and(|e| e.eq_ignore_ascii_case("pdf")) { return escolhido.into(); }
    let nome = escolhido.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    let com = |n: String| escolhido.with_file_name(n + ".pdf");
    let livre = std::iter::once(com(nome.clone())).chain((2..1000).map(|i| com(format!("{nome} {i}")))).find(|p| !p.exists());
    livre.unwrap_or_else(|| com(nome))
}

/// Deixa `faz` escrever um PDF ao lado do destino e só então troca: se algo der errado, o que havia ali continua.
pub fn trocar_pronto(destino: &Path, faz: impl FnOnce(&Path) -> Result<(), String>) -> Result<(), String> {
    let nome = destino.file_name().ok_or("caminho inválido")?.to_string_lossy().into_owned();
    let tmp = destino.with_file_name(format!(".{nome}.{}.pdf", std::process::id()));
    // um lugar em que não dá para gravar é recusado aqui: a impressão do Mac mostraria um aviso próprio e ficaria com o teclado
    fs::File::create(&tmp).and_then(|_| fs::remove_file(&tmp)).map_err(|e| e.to_string())?;
    let feito = faz(&tmp).and_then(|()| {
        let mut inicio = [0; 5];
        let leu = fs::File::open(&tmp).and_then(|mut f| f.read_exact(&mut inicio));
        if leu.is_err() || &inicio != b"%PDF-" { return Err("o arquivo não pôde ser gravado".into()); }
        match fs::rename(&tmp, destino) {
            Err(e) if e.kind() == std::io::ErrorKind::PermissionDenied => Err("ele está aberto em outro programa ou protegido".into()),
            r => r.map_err(|e| e.to_string()),
        }
    });
    if feito.is_err() { let _ = fs::remove_file(&tmp); }
    feito
}

/// O caminho de um arquivo ou pasta, com o nome como foi pedido: `dentro` devolveria o nome que já está no disco,
/// e trocar só as maiúsculas não faria nada.
fn lugar(raiz: &Path, rel: &str) -> Result<PathBuf, String> {
    dentro(raiz, rel)?;
    let r = Path::new(rel);
    let nome = r.file_name().ok_or("caminho inválido")?;
    let pasta = match r.parent().and_then(|p| p.to_str()) {
        None | Some("") => raiz.canonicalize().map_err(|e| e.to_string())?,
        Some(p) => dentro(raiz, p)?,
    };
    Ok(pasta.join(nome))
}

/// Num disco que não separa maiúsculas, "dia.md" e "Dia.md" são o mesmo arquivo, e ele pode mudar de um para o outro.
fn so_maiusculas(de: &Path, para: &Path) -> bool {
    let baixo = |p: &Path| p.to_string_lossy().to_lowercase();
    if de == para || baixo(de) != baixo(para) {
        return false;
    }
    #[cfg(unix)]
    let mesmo = {
        use std::os::unix::fs::MetadataExt;
        let id = |p: &Path| p.symlink_metadata().map(|m| (m.dev(), m.ino())).ok();
        id(de).is_some() && id(de) == id(para)
    };
    #[cfg(not(unix))]
    let mesmo = de.canonicalize().ok().is_some_and(|d| para.canonicalize().ok() == Some(d));
    mesmo
}

/// Muda um arquivo ou uma pasta de nome ou de lugar. Nunca por cima de outro.
pub fn mover(raiz: &Path, de: &str, para: &str) -> Result<(), String> {
    let (d, p) = (lugar(raiz, de)?, lugar(raiz, para)?);
    if d.symlink_metadata().is_err() {
        return Err("sumiu".into());
    }
    if p != d && p.starts_with(&d) {
        return Err("uma pasta não cabe dentro dela mesma".into());
    }
    if p.symlink_metadata().is_ok() && !so_maiusculas(&d, &p) {
        return Err("existe".into());
    }
    fs::create_dir_all(p.parent().ok_or("caminho inválido")?).map_err(|e| e.to_string())?;
    fs::rename(&d, &p).map_err(|e| e.to_string())
}

/// Entrega o arquivo ou a pasta para `fim`: a Lixeira ou, se a pessoa confirmou, `apagar_de_vez`.
pub fn apagar(raiz: &Path, rel: &str, fim: impl FnOnce(&Path) -> Result<(), String>) -> Result<(), String> {
    let p = lugar(raiz, rel)?;
    // já não está lá: é o que a pessoa queria
    if p.symlink_metadata().is_err() {
        return Ok(());
    }
    fim(&p)
}
pub fn apagar_de_vez(p: &Path) -> Result<(), String> {
    let pasta = p.symlink_metadata().map_err(|e| e.to_string())?.is_dir();
    if pasta { fs::remove_dir_all(p) } else { fs::remove_file(p) }.map_err(|e| e.to_string())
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
    fn pdf_sempre_com_a_extensao() {
        let d = pasta("extensao");
        assert_eq!(destino_pdf(&d.join("Dia 1.PDF")), d.join("Dia 1.PDF"));
        assert_eq!(destino_pdf(&d.join("v1.2")), d.join("v1.2.pdf"));
        fs::write(d.join("Dia 1.pdf"), "outro").unwrap();
        assert_eq!(destino_pdf(&d.join("Dia 1.pdf")), d.join("Dia 1.pdf"));
        assert_eq!(destino_pdf(&d.join("Dia 1")), d.join("Dia 1 2.pdf"));
    }
    #[test]
    fn pdf_que_falha_nao_apaga_o_que_havia() {
        let d = pasta("troca");
        let p = d.join("a.pdf");
        fs::write(&p, "o de antes").unwrap();
        assert!(trocar_pronto(&p, |_| Err("não deu".into())).is_err());
        assert!(trocar_pronto(&p, |_| Ok(())).is_err());
        assert!(trocar_pronto(&d.join("não existe/a.pdf"), |_| panic!("não chega a imprimir")).is_err());
        assert!(trocar_pronto(&p, |t| fs::write(t, "").map_err(|e| e.to_string())).is_err());
        assert!(trocar_pronto(&p, |t| fs::write(t, "outra coisa").map_err(|e| e.to_string())).is_err());
        assert_eq!(fs::read_to_string(&p).unwrap(), "o de antes");
        trocar_pronto(&p, |t| fs::write(t, "%PDF-1.7 novo").map_err(|e| e.to_string())).unwrap();
        assert_eq!(fs::read_to_string(&p).unwrap(), "%PDF-1.7 novo");
        assert_eq!(fs::read_dir(&d).unwrap().count(), 1);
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
    #[test]
    fn move_sem_passar_por_cima() {
        let d = pasta("move");
        for (p, c) in [("a.md", "a"), ("b.md", "b"), ("Notas/c.md", "c"), ("Notas/planilha.xlsx", "x")] {
            gravar(&d, p, c.as_bytes(), None).unwrap();
        }
        assert_eq!(mover(&d, "a.md", "b.md").unwrap_err(), "existe");
        assert_eq!(mover(&d, "nada.md", "x.md").unwrap_err(), "sumiu");
        assert!(mover(&d, "Notas", "Notas/dentro").is_err());
        for (de, para) in [("a.md", "../a.md"), ("../a.md", "x.md"), ("", "x.md"), ("a.md", "")] {
            assert!(mover(&d, de, para).is_err(), "{de} {para}");
        }
        assert_eq!(fs::read_to_string(d.join("b.md")).unwrap(), "b");
        mover(&d, "a.md", "Nova/dentro/a.md").unwrap();
        mover(&d, "Notas", "Nova/Notas").unwrap();
        assert_eq!(fs::read_to_string(d.join("Nova/dentro/a.md")).unwrap(), "a");
        assert_eq!(fs::read_to_string(d.join("Nova/Notas/planilha.xlsx")).unwrap(), "x");
        assert!(!d.join("Notas").exists() && !d.join("a.md").exists());
    }
    #[test]
    fn troca_so_as_maiusculas() {
        let d = pasta("maiusculas");
        gravar(&d, "Notas/dia.md", b"x", None).unwrap();
        mover(&d, "Notas/dia.md", "Notas/Dia.md").unwrap();
        mover(&d, "Notas", "notas").unwrap();
        let nomes = |p: &Path| fs::read_dir(p).unwrap().map(|e| e.unwrap().file_name().into_string().unwrap()).collect::<Vec<_>>();
        assert_eq!((nomes(&d), nomes(&d.join("notas"))), (vec!["notas".to_string()], vec!["Dia.md".to_string()]));
    }
    #[test]
    fn apaga_so_o_que_foi_pedido() {
        let d = pasta("apaga");
        for p in ["a.md", "Notas/b.md", "Notas/c.md", "fica.md"] {
            gravar(&d, p, b"x", None).unwrap();
        }
        assert!(apagar(&d, "", apagar_de_vez).is_err());
        assert!(apagar(&d, "../x", apagar_de_vez).is_err());
        assert_eq!(apagar(&d, "a.md", |_| Err("sem lixeira".into())).unwrap_err(), "sem lixeira");
        assert!(d.join("a.md").exists());
        apagar(&d, "a.md", apagar_de_vez).unwrap();
        apagar(&d, "Notas", apagar_de_vez).unwrap();
        apagar(&d, "Notas", apagar_de_vez).unwrap();
        assert_eq!(fs::read_dir(&d).unwrap().count(), 1);
    }
    #[cfg(unix)]
    #[test]
    fn apagar_um_atalho_deixa_o_que_ele_aponta() {
        let d = pasta("atalho-apaga");
        gravar(&d, "Notas/b.md", b"x", None).unwrap();
        std::os::unix::fs::symlink(d.join("Notas"), d.join("sai")).unwrap();
        apagar(&d, "sai", apagar_de_vez).unwrap();
        assert!(d.join("Notas/b.md").exists() && d.join("sai").symlink_metadata().is_err());
    }
}
