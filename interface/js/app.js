// Liga a interface (Principal) aos arquivos do computador.
const { dirOf, nameOf, titulo } = Principal.util, NT = window.__TAURI__, inv = NT && NT.core.invoke, WIN = NT && NT.window.getCurrentWindow();
const pref = (() => { let v = {}; try { v = JSON.parse(localStorage.getItem('lauda') || '{}'); } catch (e) { } return { get: k => v[k], set: (k, x) => { v[k] = x; try { localStorage.setItem('lauda', JSON.stringify(v)); } catch (e) { } } }; })();
const NOMEF = p => p.split(/[\\/]/).filter(Boolean).pop() || p, SEPF = p => (p.includes('\\') ? '\\' : '/');
const PASTA = 'M2.500 15V5.500A1.500 1.500 0 0 1 4 4h3.500l2 2H16a1.500 1.500 0 0 1 1.500 1.500V15a1.500 1.500 0 0 1-1.500 1.500H4A1.500 1.500 0 0 1 2.500 15zM2.500 8.500h15';
const FOLHA = 'M11.500 2.500H6A1.500 1.500 0 0 0 4.500 4v12A1.500 1.500 0 0 0 6 17.500h8a1.500 1.500 0 0 0 1.500-1.500V6.500zM11.500 2.500v4h4M7.500 10.500h5M7.500 13.500h3.500';
const nfc = p => MAC && p ? p.normalize('NFC') : p; // o Finder grava "é" como e + acento; os dois nomes levam ao mesmo arquivo
const ordem = (a, b) => a.p.localeCompare(b.p, LOCAL, { numeric: true });

class App extends Principal {
  constructor(p) {
    super(p); window.__app = this; if (!NT) return;
    this.raiz = null; this.info = new Map(); this.fila = new Map(); this.vez = Promise.resolve();
    Object.assign(this.state, { home: true, look: pref.get('look'), theme: pref.get('theme') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') });
  }
  componentDidMount() {
    super.componentDidMount(); if (!NT) return;
    window.addEventListener('focus', () => this.reler()); window.addEventListener('blur', () => this.descarregar());
    window.addEventListener('keydown', e => {
      const k = e.key.toLowerCase(), c = mod(e); if (k === 'f5' || c && k === 'r') { e.preventDefault(); return; } if (!c || e.altKey) return;
      if (k === 's') { e.preventDefault(); this.descarregar(); } else if (k === 'o') { e.preventDefault(); this.pedir(e.shiftKey ? 'arquivo' : 'pasta'); } else if (k === 'n') { e.preventDefault(); this.novo(); }
    }, true);
    const DR = e => e.target.closest('header,.home,.lado') && !e.target.closest('button,input,textarea,a,label,[role=menu],[role=dialog]:not(.home),.pop,.doc') && !(e.target.closest('.home') && e.clientY > 52);
    window.addEventListener('mousedown', e => { if (e.button === 0 && DR(e)) { e.preventDefault(); e.detail === 2 ? WIN.toggleMaximize() : WIN.startDragging(); } });
    WIN.onCloseRequested(async e => { if (this.raiz && (this.fila.size || this.ocupado)) { e.preventDefault(); await this.descarregar(); if (!this.fila.size) WIN.destroy(); } });
    const pedido = () => inv('pedido').then(p => p && this.abrir(p)); NT.event.listen('pedido', pedido); this.voltar().then(pedido);
    if (MAC) inv('idioma', { textos: DIC });
    if (MAC) { NT.event.listen('menu', e => this.menu(e.payload)); const cheia = () => WIN.isFullscreen().then(f => document.documentElement.classList.toggle('cheia', f)); window.addEventListener('resize', () => [0, 400, 1200].forEach(t => setTimeout(cheia, t))); cheia(); } // a janela só diz que saiu da tela cheia depois da animação
  }
  componentDidUpdate(...a) {
    super.componentDidUpdate(...a); if (!NT) return; const s = this.state;
    if (s.look !== this.lk0) { this.lk0 = s.look; pref.set('look', s.look); } if (s.theme !== this.th0) { this.th0 = s.theme; pref.set('theme', s.theme); }
    const t = s.home ? 'Lauda' : this.rot(this.path()) + ' · Lauda'; if (t !== this.tt) { this.tt = t; WIN.setTitle(t); }
    if (this.raiz && !s.home && this.path() !== this.ult) { this.ult = this.path(); this.lembrar({ c: this.raiz + SEPF(this.raiz) + this.ult.replace(/\//g, SEPF(this.raiz)), k: 'doc', n: this.rot(this.ult), s: [s.root, ...this.onde(this.ult).split('/').filter(Boolean)].join(' / ') }); }
  }
  menu(id) { // escolhas da barra de menus do Mac; os atalhos com ⌘ chegam antes à página
    const s = this.state, a = document.activeElement, campo = a && /^(INPUT|TEXTAREA)$/.test(a.nodeName);
    const tecla = (key, shiftKey) => (a && a !== document.body ? a : this.viz || this.ta || document.querySelector('.app')).dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, metaKey: true, bubbles: true, cancelable: true }));
    if (id === 'novo') this.novo(); else if (id === 'pasta' || id === 'arquivo') this.pedir(id); else if (id === 'salvar') this.descarregar(); else if (id === 'inicio') { if (!s.dg) this.renderVals().goHome(); } else if (id === 'buscar') { if (!s.home) tecla('k'); }
    else if ((id === 'desfazer' || id === 'refazer') && tecla('z', id === 'refazer')) { if (campo) document.execCommand(id === 'desfazer' ? 'undo' : 'redo'); else if (!s.home && !s.dg) this.undo(id === 'desfazer'); }
  }
  // ---- idioma: os textos são escolhidos quando a página carrega, então trocar é salvar e carregar de novo
  async trocarIdioma(id) {
    if (id === IDIOMA) return; await this.descarregar(); if (this.fila.size) { this.aviso(diz('Ainda há mudanças que não consegui salvar. Não troquei de idioma para não perder nada.')); return; }
    pref.set('idioma', id === DO_SISTEMA ? undefined : id); pref.set('volta', this.raiz ? { raiz: this.raiz, doc: this.path() } : undefined); location.reload();
  }
  async voltar() { // depois da troca, reabre a pasta que estava aberta
    const v = pref.get('volta'); if (!v) return; pref.set('volta', undefined); await this.abrir(v.raiz, false, v.doc); if (this.raiz === v.raiz) this.setState({ home: true });
  }
  aviso(t) { this.setState({ note: t }); }
  // ---- abrir
  async pedir(tipo) { const c = await inv('escolher', { tipo, titulo: tipo === 'pasta' ? diz('Abrir pasta') : tipo === 'arquivo' ? diz('Abrir arquivo') : diz('Novo documento'), nome: diz('Sem título') + '.md' }); if (c) await this.abrir(c, tipo === 'novo'); }
  novo() { if (this.raiz) { this.setState({ home: false, side: true }); this.making('doc', ''); } else if (this.base) this.abrir(this.base.raiz + SEPF(this.base.raiz) + diz('Início§documento') + '.md', true); else this.pedir('novo'); }
  async abrir(caminho, novo = false, doc) {
    await this.descarregar(); let r; if (this.fila.size) { this.aviso(diz('Ainda há mudanças que não consegui salvar. Não troquei de pasta para não perder nada.')); return; }
    try { r = await inv('abrir', { caminho, novo }); if (doc) r.sel = doc; } catch (e) { pref.set('rec', (pref.get('rec') || []).filter(x => x.c !== caminho)); this.setState({ home: true, erro: e === 'sumiu' ? diz('“{0}” não está mais nesse lugar.', NOMEF(caminho)) : diz('Não consegui abrir “{0}”.', NOMEF(caminho)) }); return; }
    if (!r.docs.length) { this.raiz = null; this.base = r; this.setState({ home: true, erro: diz('A pasta “{0}” ainda não tem documentos. “Novo documento” cria o primeiro nela.', r.nome) }); return; }
    this.usar(r); if (!r.sel) this.lembrar({ c: r.raiz, k: 'dir', n: r.nome, s: r.docs.length });
  }
  entra(d) { d.p = nfc(d.p); let m = d.m; const bom = m[0] === '\ufeff', eol = /\r\n/.test(m) ? '\r\n' : '\n'; m = m.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n'); this.info.set(d.p, { mt: d.mt, bom, eol, ro: d.ro }); return { p: d.p, m }; }
  usar(r) {
    this.raiz = r.raiz; this.base = null; this.info = new Map(); this.fila.clear(); this.ult = null; const docs = r.docs.map(d => this.entra(d)).sort(ordem);
    let cur = r.sel ? docs.findIndex(d => d.p === nfc(r.sel)) : docs.findIndex(d => /^(início|inicio|index|readme|home)\.md$/i.test(d.p)); if (cur < 0) cur = Math.max(0, docs.findIndex(d => !d.p.includes('/')));
    const closed = {}; if (docs.length > 60) docs.forEach(d => { const k = dirOf(d.p); if (k) closed[k] = true; }); let k = dirOf(docs[cur].p); while (k) { delete closed[k]; k = dirOf(k); }
    this.imagens(r.imagens); this.un = {}; this.pos = {}; this.lc = {}; this.lv = null; this.cur_ = -1; if (this.viz) this.viz._i = -1; if (this.vb) this.vb.scrollTop = 0;
    this.setState({ docs, cur, hist: [cur], hi: 0, closed, dirs: r.vazias.map(nfc), mk: null, fresh: null, root: r.nome, head: 0, ask: null, home: false, erro: null, dg: null, note: r.cortado ? diz('Pasta muito grande: mostrei só uma parte dos arquivos.') : null });
  }
  lista(L) { L.docs.forEach(d => { d.p = nfc(d.p); }); L.vazias = L.vazias.map(nfc); return L; }
  imagens(L) { const b = this.raiz + SEPF(this.raiz); this.assets = {}; L.forEach(p => { this.assets[nfc(p)] = NT.core.convertFileSrc(b + p.replace(/\//g, SEPF(b))); }); }
  load(l) { return NT ? undefined : super.load(l); }
  lembrar(x) { pref.set('rec', [x, ...(pref.get('rec') || []).filter(y => y.c !== x.c)].slice(0, 12)); }
  recents() {
    if (!NT) return super.recents(); const L = (pref.get('rec') || []).slice(0, 6).map(x => ({ d: x.k === 'dir' ? PASTA : FOLHA, name: x.n, sub: x.k === 'dir' ? conta(parseInt(x.s), '{0} documento', '{0} documentos') : x.s, /* a lista guarda só o número, para mudar com o idioma */ run: () => this.abrir(x.c) }));
    return L.length ? L : [{ d: PASTA, name: diz('Caderno de exemplo'), sub: diz('Para experimentar. Nada é salvo.'), run: () => { this.raiz = null; this.setState({ home: false, erro: null }); } }];
  }
  // ---- salvar sozinho, meio segundo depois da última mudança
  put(i, m, cb) {
    const d = this.state.docs[i], f = NT && this.raiz && this.info.get(d.p);
    if (f && f.ro) { this.lv = null; if (this.viz) this.viz._md = null; this.setState({ note: diz('Este arquivo não está em UTF-8. Abri só para leitura, para não estragar os acentos.') }); return; }
    super.put(i, m, cb); if (NT && this.raiz) this.sujar(d.p, m);
  }
  create(p) { super.create(p); if (NT && this.raiz) { this.info.set(p, { mt: null, eol: '\n' }); this.sujar(p, '# ' + titulo(p) + '\n'); } }
  made(ok) {
    const m = this.state.mk, n = this.state.dirs.length; super.made(ok);
    if (NT && this.raiz && ok && m && m.kind === 'dir') this.setState({}, () => { const D = this.state.dirs; if (D.length > n) inv('criar_pasta', { p: D[D.length - 1] }).catch(e => this.aviso(diz('Não consegui criar a pasta: {0}', diz(String(e))))); });
  }
  sujar(p, m) { this.fila.set(p, m); clearTimeout(this.tmo); this.tmo = setTimeout(() => this.descarregar(), 500); if (this.state.sv !== 'indo') this.setState({ sv: 'indo' }); }
  descarregar() { clearTimeout(this.tmo); if (!this.fila.size) return this.vez; return this.vez = this.vez.then(() => this.grava()); }
  async grava() {
    this.ocupado = true; let falha = null;
    for (const [p, m] of [...this.fila]) {
      const f = this.info.get(p) || { mt: null, eol: '\n' }, t = (f.bom ? '\ufeff' : '') + (f.eol === '\r\n' ? m.replace(/\n/g, '\r\n') : m); this.fila.delete(p);
      try { f.mt = await inv('gravar', { base: this.raiz, p, m: t, visto: f.mt }); this.info.set(p, f); }
      catch (e) { if (e === 'mudou' || e === 'existe') await this.conflito(p, m, t); else { if (!this.fila.has(p)) this.fila.set(p, m); falha = e; } }
    }
    this.ocupado = false; if (falha) { this.setState({ sv: 'erro', note: diz('Não consegui salvar: {0}', diz(String(falha))) }); clearTimeout(this.tmo); this.tmo = setTimeout(() => this.descarregar(), 5000); } else if (!this.fila.size) this.setState({ sv: 'ok' });
  }
  async conflito(p, m, t) { // o arquivo mudou fora do Lauda: guarda a versão daqui ao lado e mostra a do disco
    const ag = this.state.docs.find(d => d.p === p), fi = this.info.get(p) || {}; if (ag && ag.m !== m) { m = ag.m; t = fi.eol === '\r\n' ? m.replace(/\n/g, '\r\n') : m; }
    const b = p.replace(/\.(md|markdown)$/i, ''); let q, mt, k = 1;
    for (; k < 50; k++) { q = b + ' (' + diz('minha versão') + (k > 1 ? ' ' + k : '') + ').md'; try { mt = await inv('gravar', { base: this.raiz, p: q, m: t, visto: null }); break; } catch (e) { if (e !== 'existe') { this.aviso(diz('Não consegui salvar “{0}”: {1}', nameOf(p), diz(String(e)))); return; } } }
    this.info.set(q, { mt, eol: '\n' }); this.fila.delete(p); let novo = null; try { novo = this.entra(await inv('ler', { p })); } catch (e) { }
    this.trocar([...this.state.docs.filter(d => d.p !== p && d.p !== q), ...(novo ? [novo] : []), { p: q, m }].sort(ordem)); this.aviso(diz('“{0}” mudou fora do Lauda. Guardei a sua versão em “{1}”.', nameOf(p), nameOf(q)));
  }
  trocar(docs, dirs) { // troca a lista mantendo o que está aberto
    this.setState(s => {
      const at = p => docs.findIndex(d => d.p === p), de = i => at(s.docs[i].p); let cur = de(s.cur); const some = cur < 0; if (some) cur = 0; const hist = some ? [cur] : s.hist.map(de).filter(i => i >= 0), re = o => { const r = {}; Object.keys(o).forEach(i => { const j = s.docs[i] ? de(i) : -1; if (j >= 0) r[j] = o[i]; }); return r; };
      this.un = re(this.un); this.pos = re(this.pos); this.lc = {}; this.lv = null; if (this.viz && !some) this.viz._i = this.viz._i === s.cur ? cur : -1; this.cur_ = some ? -1 : cur;
      return { docs, cur, hist, hi: Math.max(0, some ? 0 : Math.min(hist.lastIndexOf(cur), hist.length - 1)), ...(dirs ? { dirs } : {}) };
    });
  }
  async reler() { // ao voltar para a janela, traz o que mudou no disco
    if (!this.raiz || this.fila.size || this.ocupado || this.lendo) return; this.lendo = true;
    try {
      const r = this.raiz, L = this.lista(await inv('listar')), tem = new Map(this.state.docs.map(d => [d.p, d])), muda = L.docs.filter(x => { const f = this.info.get(x.p); return !tem.has(x.p) || !f || f.mt !== x.mt; });
      const lido = new Map(); for (const x of muda) { try { lido.set(x.p, await inv('ler', { p: x.p })); } catch (e) { } }
      const ok = new Set(L.docs.map(x => x.p)); let foi = this.state.docs.filter(d => !ok.has(d.p)); if (L.cortado || foi.length === this.state.docs.length) foi = [];
      if (this.raiz !== r || this.fila.size || this.ocupado) return; this.imagens(L.imagens);
      if (lido.size || foi.length) { const fora = new Set(foi.map(d => d.p)); if (fora.has(this.path())) this.aviso(diz('“{0}” foi apagado ou movido fora do Lauda.', nameOf(this.path()))); const docs = this.state.docs.filter(d => !fora.has(d.p) && !lido.has(d.p)); for (const d of lido.values()) docs.push(this.entra(d)); this.trocar(docs.sort(ordem), L.vazias); }
    } catch (e) { } finally { this.lendo = false; }
  }
  addImages(files) {
    if (!NT || !this.raiz) return super.addImages(files); const F = [...files].filter(f => /^image\//.test(f.type)), antes = new Set(Object.keys(this.assets)); if (!super.addImages(F)) return false;
    Object.keys(this.assets).filter(k => !antes.has(k)).forEach((k, i) => F[i].arrayBuffer().then(b => inv('gravar_imagem', { p: k, dados: [...new Uint8Array(b)] })).catch(e => this.aviso(diz('Não consegui guardar a imagem: {0}', diz(String(e)))))); return true;
  }
  follow(l) { if (NT && l.u && /^(https?:|mailto:)/i.test(l.u)) { NT.core.invoke('plugin:opener|open_url', { url: l.u }).catch(() => this.aviso(diz('Não consegui abrir o endereço.'))); return; } super.follow(l); }
  renderVals() {
    const v = super.renderVals(); if (!NT) return { ...v, winMin: null, winMax: null, winClose: null }; const s = this.state, k0 = v.onKey;
    return { ...v, winMin: () => WIN.minimize(), winMax: () => WIN.toggleMaximize(), winClose: () => WIN.close(), pickDir: () => this.pedir('pasta'), pickFile: () => this.pedir('arquivo'), homeNew: () => this.novo(),
      erro: s.erro || '', temErro: !!s.erro, onKey: e => { if (s.home && !this.raiz && e.key === 'Escape') return; k0(e); },
      stats: v.stats + (this.raiz ? '\n' + (s.sv === 'indo' ? diz('Salvando…') : s.sv === 'erro' ? diz('Não salvo') : diz('Salvo no computador')) : '\n' + diz('Exemplo: nada é salvo')) };
  }
}
