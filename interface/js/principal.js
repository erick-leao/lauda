// ações de tabela: nome, operação e deslocamento a partir da célula atual
const TOPS = { up: { n: diz('Inserir linha acima'), s: diz('Acima'), op: 'row+' }, down: { n: diz('Inserir linha abaixo'), s: diz('Abaixo'), op: 'row+', r: 1 }, left: { n: diz('Inserir coluna à esquerda'), s: diz('À esquerda'), op: 'col+' }, right: { n: diz('Inserir coluna à direita'), s: diz('À direita'), op: 'col+', c: 1 }, 'row-': { n: diz('Remover linha'), s: diz('Remover'), op: 'row-' }, 'col-': { n: diz('Remover coluna'), s: diz('Remover'), op: 'col-' }, 'del-': { n: diz('Remover tabela'), s: diz('Remover tabela'), op: 'del' } };
// ícones: i0 = tabela que já existe, i1 = faixa que entra ou sai, i2 = sinal dentro da faixa
const TI = {
  up: { i0: rr(3.75, 13.25, 16.5, 7.5, 2) + 'M12 13.25v7.5', i1: rr(3, 2.5, 18, 7.5, 2.2), i2: 'M12 4.25v4M10 6.25h4' }, down: { i0: rr(3.75, 3.25, 16.5, 7.5, 2) + 'M12 3.25v7.5', i1: rr(3, 14, 18, 7.5, 2.2), i2: 'M12 15.75v4M10 17.75h4' },
  left: { i0: rr(13.25, 3.75, 7.5, 16.5, 2) + 'M13.25 12h7.5', i1: rr(2.5, 3, 7.5, 18, 2.2), i2: 'M6.25 10v4M4.25 12h4' }, right: { i0: rr(3.25, 3.75, 7.5, 16.5, 2) + 'M3.25 12h7.5', i1: rr(14, 3, 7.5, 18, 2.2), i2: 'M17.75 10v4M15.75 12h4' },
  'row-': { i0: 'M3.75 5.75v-.5a2 2 0 0 1 2-2h12.5a2 2 0 0 1 2 2v.5M3.75 18.25v.5a2 2 0 0 0 2 2h12.5a2 2 0 0 0 2-2v-.5', i1: rr(3, 8.25, 18, 7.5, 2.2), i2: 'M10 12h4' }, 'col-': { i0: 'M5.75 3.75h-.5a2 2 0 0 0-2 2v12.5a2 2 0 0 0 2 2h.5M18.25 3.75h.5a2 2 0 0 1 2 2v12.5a2 2 0 0 1-2 2h-.5', i1: rr(8.25, 3, 7.5, 18, 2.2), i2: 'M10 12h4' }, 'del-': { i0: '', i1: '', i2: '' }
};
const cutTable = (op, t, r, c) => {
  const mk = (g, k) => { const x = document.createElement(g); x.innerHTML = '<br>'; const a = k && k.getAttribute('align'); if (a) x.setAttribute('align', a); return x; }; let to;
  if ((op === 'row-' && t.rows.length === 1) || (op === 'col-' && t.rows[0].cells.length === 1)) op = 'del';
  if (op === 'row+') { const R = document.createElement('tr'), H = t.rows[0], B = t.tBodies[0] || t.createTBody(); [...H.cells].forEach(k => { const d = mk('td', k); if (!r) { d.replaceChildren(...k.childNodes); k.innerHTML = '<br>'; } R.append(d); }); B.insertBefore(R, B.rows[Math.max(1, r) - 1] || null); to = (r ? R : H).cells[0]; }
  if (op === 'col+') { [...t.rows].forEach((R, i) => R.insertBefore(mk(i ? 'td' : 'th'), R.cells[c] || null)); to = t.rows[0].cells[c]; }
  if (op === 'row-') { if (r) t.rows[r].remove(); else { const n = t.rows[1], H = t.tHead.rows[0]; [...H.cells].forEach((h, i) => { h.replaceChildren(...(n.cells[i] ? n.cells[i].childNodes : [])); if (!h.firstChild) h.innerHTML = '<br>'; }); n.remove(); } r = Math.min(r, t.rows.length - 1); to = t.rows[r].cells[Math.min(c, t.rows[r].cells.length - 1)]; }
  if (op === 'col-') { [...t.rows].forEach(R => R.cells[c] && R.cells[c].remove()); c = Math.min(c, t.rows[0].cells.length - 1); to = t.rows[Math.min(r, t.rows.length - 1)].cells[c]; }
  if (op === 'del') { const p = document.createElement('p'); p.innerHTML = '<br>'; t.replaceWith(p); to = p; }
  return to;
};
// ---- "Mais opções": o que o Markdown aceita além da barra
let KX;
const katexLib = () => window.katex ? Promise.resolve(window.katex) : KX || (KX = carrega('katex.min.js').then(() => { if (!window.katex) throw new Error('lib'); return window.katex; }).catch(e => { KX = null; throw e; }));
const MORE = [
  ['hr', diz('Linha divisória'), 'M3 10h14M6 5h8M6 15h8', '---', diz('Separa duas partes do texto')],
  ['pb', diz('Quebra de página'), 'M5 7V3.500h10V7M5 13v3.500h10V13M2.500 10h2M7 10h2M11 10h2M15.500 10h2', diz('ao imprimir'), diz('Começa uma página nova na impressão e no PDF')],
  ['pre', diz('Bloco de código'), 'M3 4.500h14v11H3zM6.500 8l2 2-2 2M10.500 12.500h3', '```', diz('Trecho de código com cores por linguagem')],
  ['fx', diz('Fórmula'), 'M15 5V3.500H5L10.500 10 5 16.500h10V15', '$$', diz('Fórmula matemática em uma linha só dela')],
  ['fold', diz('Seção recolhível'), 'M4 4.500l3 2.500-3 2.500M10 7h7M10 11h7M10 15h5', '<details>', diz('Texto que abre e fecha com um clique na seta')],
  ['fn', diz('Nota de rodapé'), 'M3 5h8M3 9h6M3 16h14M15 4v5M13.500 5l1.500-1', '[^1]', diz('Número no texto e explicação no fim do documento')],
  ['cm', diz('Comentário'), 'M4 4h12v9H9.500L6 16v-3H4z', diz('não aparece'), diz('Anotação que só aparece aqui, fora da leitura')]];
const MTX = [['mark', diz('Destaque'), 'M4 16.500h12M7 12.500l-.500-2.500 6-6.500 3 3-6 6.500z'], ['u', diz('Sublinhado'), 'M6 3.500v5.500a4 4 0 0 0 8 0V3.500M5 16.500h10'], ['sup', diz('Sobrescrito'), 'M3.500 7l6 8.500M9.500 7l-6 8.500M13 4.500c.4-1.600 3-1.500 3 .1 0 1.200-3 2-3 3.400h3.200'], ['sub', diz('Subscrito'), 'M3.500 4l6 8.500M9.500 4l-6 8.500M13 13c.4-1.600 3-1.500 3 .1 0 1.200-3 2-3 3.400h3.200'], ['kbd', diz('Tecla'), 'M3.500 4.500h13v11h-13zM7.500 7.500v5M12 7.500l-4 3M9.500 9.500l2.700 3'], ['fxi', diz('Fórmula na linha'), 'M4 14c2 0 2-8 5-8M5 9.500h4M11 9l5 6M16 9l-5 6']];
const FXB = [[diz('Fração'), 'a/b', '\\frac{a}{b}'], [diz('Raiz'), '√x', '\\sqrt{x}'], [diz('Potência'), 'x²', 'x^{2}'], [diz('Índice'), 'xₙ', 'x_{n}'], [diz('Soma'), '∑', '\\sum_{i=1}^{n} '], [diz('Integral'), '∫', '\\int_{a}^{b} '], [diz('Multiplicação'), '×', '\\times '], [diz('Pi'), 'π', '\\pi ']];
const LANGS = [['', diz('Texto')], ['js', 'JavaScript'], ['ts', 'TypeScript'], ['python', 'Python'], ['html', 'HTML'], ['css', 'CSS'], ['json', 'JSON'], ['yaml', 'YAML'], ['bash', diz('Terminal')], ['sql', 'SQL'], ['java', 'Java'], ['csharp', 'C#'], ['php', 'PHP'], ['go', 'Go'], ['rust', 'Rust']];
const TAGOF = { mark: 'mark', u: 'u', sup: 'sup', sub: 'sub', kbd: 'kbd' }, INS = { mark: 'mark', u: 'u,ins', sup: 'sup:not(.fnr)', sub: 'sub', kbd: 'kbd' };
const newP = () => { const p = document.createElement('p'); p.innerHTML = '<br>'; return p; };
class Component extends Tela {
  constructor(p) {
    super(p);
    const docs = DOCS.map(d => ({ ...d })), cur = Math.max(0, docs.findIndex(d => d.p === (p.doc ?? diz('Viagens/Viagem a Lisboa.md'))));
    this.state = { docs, cur, hist: [cur], hi: 0, closed: {}, dirs: [], root: diz('Caderno'), w: 1360, head: 0, q: '', sel: 0, fmt: {}, gr: p.pop === 'table' && !p.inside ? 6 : 0, gc: p.pop === 'table' && !p.inside ? 6 : 0 };
    this.assets = {}; this.un = {}; this.pos = {}; this.lc = {};
    const r = k => el => { this[k] = el; };
    this.refs_ = { vizRef: r('viz'), hlRef: r('hl'), taRef: r('ta'), codeBox: r('cb'), vizBox: r('vb'), wrapRef: r('wrap'), barRef: r('bar'), popRef: r('popEl'), fileRef: r('file'), urlRef: r('urlEl'), fxRef: el => { if (el && el !== this.fxTa) { this.fxTa = el; el.value = this.fxEl ? this.fxEl.dataset.src : ''; el.focus({ preventScroll: true }); el.select(); } if (!el) this.fxTa = null; },
      mdRef: r('mdf'), dirRef: el => { this.dir = el; if (el) el.webkitdirectory = true; }, artRef: el => { if (el) this.assets[diz('Viagens/imagens/eletrico-28.svg')] = el.src; },
      mkRef: el => { if (el && el !== this.mkEl) { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest' }); } this.mkEl = el; }, outRef: r('outEl'), navRef: r('navEl'), findRef: el => { if (el && !this.fi && this.state.finding) el.focus(); this.fi = el; }, linkRef: el => { if (el && !this.lk) el.focus(); this.lk = el; } };
    this.size = () => { if (window.innerWidth !== this.state.w) { this.unhover(); this.setState({ w: window.innerWidth }); } else this.placePop(); };
  }
  componentDidMount() {
    this.size(); window.addEventListener('resize', this.size); this.paint(); try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (e) { }
    if (this.props.hover) { const f = () => { const t = this.viz && this.viz.querySelector('table'); if (t) { this.tb = { t, r: 2, c: 1, near: '' }; this.place(); const b = this.state.tb; this.setState({ open: 'col', pin: { x: b.x + b.w / 2, y: b.y + b.h / 2 } }); this.aim('right', this.tb); } }; setTimeout(f, 60); setTimeout(f, 900); }
    if (this.props.pop === 'new') setTimeout(() => { const b = document.querySelector('.rw.dir .ad[data-p="' + this.props.at + '"]'); if (b && !this.state.nw) this.menuNew({ currentTarget: b }, this.props.at); }, 60);
    if (this.props.inside) { const f = () => { const t = this.viz && this.viz.querySelector('table'); if (t && this.pop() === 'table') { this.at = { t, r: 2, c: 1 }; this.setState({ demo: true }); this.aim('down', this.at); } }; setTimeout(f, 60); setTimeout(f, 900); }
  }
  componentWillUnmount() { window.removeEventListener('resize', this.size); }
  componentDidUpdate() {
    if (this.fxEl && this.pop() !== 'fx') this.fxDone(); this.paint(); const nk = this.state.cur + ':' + this.state.fresh + ':' + this.state.root, nr = this.navEl && this.navEl.querySelector('.rw.fr') || this.navEl && this.navEl.querySelector('.rw.on'); if (nr && this.navK !== nk) { this.navK = nk; nr.scrollIntoView({ block: 'nearest' }); }
    const o = this.outEl, k = this.state.cur + ':' + this.state.head; if (!o || this.seen === k) return; this.seen = k;
    const b = o.querySelector('button.on'); if (!b) return; const p = o.getBoundingClientRect(), r = b.getBoundingClientRect(); if (r.top < p.top + 20) o.scrollTop += r.top - p.top - 60; else if (r.bottom > p.bottom - 20) o.scrollTop += r.bottom - p.bottom + 60;
  }
  mode() { return this.state.mode ?? this.props.mode ?? 'visual'; }
  theme() { return this.state.theme ?? this.props.theme ?? 'light'; }
  pop() { return this.state.pop === undefined ? this.props.pop ?? null : this.state.pop; }
  path() { return this.state.docs[this.state.cur].p; }
  md() { return this.state.docs[this.state.cur].m; }
  live() { return this.lv && this.lv.i === this.state.cur ? this.lv.m : this.md(); }
  paint() {
    const md = this.md(), v = this.viz, i = this.state.cur, c = this.cur_ !== i, k = this.theme() + (this.props.accent || '');
    if (v && (v._md !== md || v._i !== i || v._n !== this.state.docs.length)) { v.innerHTML = toHtml(md); v._a = md; v._b = null; v._md = md; v._i = i; v._n = this.state.docs.length; this.tb = null; this.dress(); }
    if (v && v._k !== k) { v._k = k; this.draw(); }
    if (this.ta && this.ta.value !== md) this.ta.value = md;
    if (this.hl && this.hl._md !== md) { this.hl.innerHTML = paintCode(md); this.hl._md = md; }
    if (c) { this.cur_ = i; const y = this.want || 0; this.want = 0; if (this.vb) this.vb.scrollTop = y; if (this.cb) this.cb.scrollTop = y; }
    this.placePop();
  }
  placePop() {
    const p = this.popEl, b = this.bar && this.bar.querySelector('[data-k="' + this.pop() + '"]'); if (!p || !b) return;
    const o = p.offsetParent.getBoundingClientRect(), r = b.getBoundingClientRect(), x = r.left + r.width / 2 - o.left - p.offsetWidth / 2;
    p.style.left = Math.max(0, Math.min(x, o.width - p.offsetWidth)) + 'px'; p.style.bottom = o.bottom - this.bar.getBoundingClientRect().top + 10 + 'px';
  }
  dress() {
    const v = this.viz, d = dirOf(this.path()); if (!v) return;
    const ends = (c, before) => { const e = before ? before.previousElementSibling : c.lastElementChild; if (!e || /^(FIGURE|TABLE|PRE|HR|BLOCKQUOTE|DETAILS)$/.test(e.nodeName) || e.className === 'cm') c.insertBefore(newP(), before || null); }; ends(v, this.fns()); v.querySelectorAll('.fbody').forEach(b => ends(b)); this.notes();
    v.querySelectorAll('a').forEach(a => { const u = a.getAttribute('href') || '', out = /^[a-z]+:/i.test(u), ok = out || this.find(a.dataset.w ? { w: a.dataset.w } : { u }); a.className = !ok ? 'no' : /^https?:/i.test(u) ? 'ext' : ''; a.title = ok ? (out ? u : dec(u)) : diz('Documento ainda não existe'); });
    v.querySelectorAll('img[data-src]').forEach(m => { const u = m.dataset.src, s = /^(https?|blob):/i.test(u) ? u : this.assets[join(d, dec(u))], f = m.closest('figure'); if (f) f.classList.toggle('miss', !s); if (s && m.getAttribute('src') !== s) { m.onload = () => { if (this.tb) this.place(); }; m.src = s; } });
    const p = v.children[1]; if (v.children[0].nodeName === 'H1' && p && p.nodeName === 'P') p.classList.toggle('lead', p.textContent.length > 70);
    this.draw(); v.querySelectorAll('.fx').forEach(f => this.fxDraw(f));
  }
  fns() { return this.viz && this.viz.querySelector(':scope>.fns'); }
  endB() { const f = this.fns(); return f ? f.previousElementSibling || this.viz : this.viz.lastElementChild || this.viz; }
  notes(sort) { // numera as notas na ordem em que aparecem no texto
    const v = this.viz, F = this.fns(), n = {}; let k = 0; v.querySelectorAll('.fnr').forEach(r => { const f = r.dataset.f; n[f] = n[f] || ++k; r.textContent = n[f]; const d = F && [...F.children].find(p => p.dataset.f === f); r.title = d ? d.textContent.replace(/↩$/, '').trim() : diz('Nota sem texto'); });
    if (!F) return; [...F.children].forEach(p => { p.dataset.n = n[p.dataset.f] || '–'; if (!p.querySelector('.fnb')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'fnb'; b.contentEditable = 'false'; b.dataset.a = 'fnb'; b.setAttribute('aria-label', diz('Voltar ao texto')); b.title = diz('Voltar ao texto'); b.textContent = '↩'; p.append(b); } });
    if (sort) [...F.children].sort((a, b) => (+a.dataset.n || 1e9) - (+b.dataset.n || 1e9)).forEach(p => F.append(p));
  }
  async fxDraw(f) {
    const src = f.dataset.src, big = f.nodeName === 'FIGURE', box = big ? f.querySelector('.fo') : f, key = f._fx = src; if (!src.trim()) { box.textContent = diz('Nova fórmula'); f.classList.add('vz'); return; }
    try { const K = await katexLib(); if (f._fx !== key) return; box.innerHTML = K.renderToString(src, { displayMode: big, output: 'mathml', throwOnError: true, strict: 'ignore', trust: false }); f.classList.remove('bad', 'vz'); f.title = big ? '' : diz('Clique para editar'); }
    catch (e) { if (f._fx !== key) return; box.textContent = src; f.classList.remove('vz'); f.classList.add('bad'); f.title = diz('A fórmula ainda não está completa'); }
  }
  openFx(f, fresh) {
    if (!f) return; this.unhover(); this.fxEl = f; this.fxOld = fresh ? '' : f.dataset.src; const w = this.wrap.getBoundingClientRect(), b = f.getBoundingClientRect(), big = f.nodeName === 'FIGURE', W = Math.min(380, w.width - 16);
    if (this.vb) { const o = b.bottom + (big ? 160 : 116) - (this.vb.getBoundingClientRect().bottom - 84); if (o > 0) this.vb.scrollTop += o; }
    this.setState({ pop: 'fx', fx: { big, W, x: Math.max(8, Math.min(b.left + b.width / 2 - w.left - W / 2, w.width - W - 8)), y: b.bottom - w.top + 8 } });
  }
  fxType(v) { const f = this.fxEl; if (!f || !f.isConnected) return; f.dataset.src = f.nodeName === 'FIGURE' ? v.replace(/\n{2,}/g, '\n') : v.replace(/[\n$]/g, ' ').trim(); this.fxDraw(f); this.readViz(); }
  fxPut(t) { const a = this.fxTa; if (!a) return; a.focus({ preventScroll: true }); const s = a.selectionStart; a.setRangeText(t, s, a.selectionEnd, 'end'); const m = t.match(/\{([^{}]*)\}/); if (m && m[1]) a.setSelectionRange(s + m.index + 1, s + m.index + 1 + m[1].length); this.fxType(a.value); }
  fxDone() {
    const f = this.fxEl; this.fxEl = null; if (!f || !f.isConnected) return; const s = getSelection(), big = f.nodeName === 'FIGURE';
    if (!f.dataset.src.trim()) { if (big) { const p = newP(); f.replaceWith(p); s.collapse(p, 0); } else f.remove(); this.readViz(true); return; }
    if (this.fxGo) { this.fxGo = false; this.viz.focus({ preventScroll: true }); if (big) this.after(f); else { let n = f.nextSibling; if (!n || n.nodeType !== 3 || !n.length) { n = document.createTextNode('\u00a0'); f.after(n); } s.collapse(n, /^[\s\u00a0]/.test(n.nodeValue) ? 1 : 0); } }
    this.readViz(true);
  }
  draw() { if (this.viz) this.viz.querySelectorAll('.mm').forEach(f => this.drawOne(f)); }
  async drawOne(f) {
    const box = f.querySelector('.dg'), src = f.dataset.src, key = f._key = this.theme() + (this.props.accent || '') + src;
    window.__mmAsset = u => this.assets[join(dirOf(this.path()), dec(u))]; try { const put = await mmDraw(box, src, this.theme(), this.props.accent || '#0A63D8'); if (f._key !== key || !box.isConnected) return; put(); mmTips(box, u => this.follow({ u })); f.classList.remove('bad'); if (this.tb) this.place(); }
    catch (e) { if (f._key !== key) return; f.classList.add('bad'); box.textContent = /^(lib|Failed to fetch)/.test(e.message || '') ? diz('Não foi possível carregar o desenho dos diagramas.') : diz('Ainda não dá para desenhar este diagrama. Clique para corrigir o código.'); }
  }
  // ---- diagramas: abrir no editor e guardar de volta no texto
  fences(md) { const r = []; let o = null; md.split('\n').forEach((l, i) => { if (!/^```/.test(l)) return; if (o) { o.b = i; if (o.mm) r.push(o); o = null; } else o = { a: i, mm: l.slice(3).trim() === 'mermaid' }; }); return r; }
  openDg(k) { const f = this.fences(this.live())[k]; if (!f) return; this.unhover(); this.keepY = [this.vb && this.vb.scrollTop, this.cb && this.cb.scrollTop]; this.setState({ dg: { k, src: this.live().split('\n').slice(f.a + 1, f.b).join('\n') }, pop: null }); }
  setDg(src) { const d = this.state.dg, L = this.live().split('\n'), f = d && this.fences(this.live())[d.k]; if (!f) return; L.splice(f.a + 1, f.b - f.a - 1, ...src.replace(/^```/gm, '').split('\n')); this.save(L.join('\n'), true); }
  closeDg() { const [v, c] = this.keepY || [], put = () => { if (this.vb && v != null) this.vb.scrollTop = v; if (this.cb && c != null) this.cb.scrollTop = c; }; this.setState({ dg: null }, () => { put(); requestAnimationFrame(() => requestAnimationFrame(put)); }); }
  newDg(tpl) {
    if (this.lnkCode) { this.blockCode('```mermaid\n' + tpl + '\n```'); const n = this.ta.value.slice(0, this.ta.selectionEnd).split('\n').length - 1; this.setState({ pop: null }, () => this.openDg(Math.max(0, this.fences(this.ta.value).findIndex(f => f.b >= n - 1)))); return; }
    this.setState({ pop: null }); this.restore(); const el = this.drop(figMm(tpl)); el.scrollIntoView({ block: 'center' }); this.readViz(true); const k = [...this.viz.querySelectorAll('.mm')].indexOf(el); setTimeout(() => this.openDg(k), 0);
  }
  copy(e) { const t = this.cpEl && this.cpEl.textContent.replace(/\n$/, ''); if (!t) return; const ok = () => { this.setState(s => ({ cp: s.cp && { ...s.cp, ok: true } })); }, old = () => { const x = document.createElement('textarea'); x.value = t; x.style.cssText = 'position:fixed;opacity:0'; document.body.append(x); x.select(); document.execCommand('copy'); x.remove(); ok(); }; try { navigator.clipboard.writeText(t).then(ok, old); } catch (x) { old(); } }
  save(m, hard) {
    const i = this.state.cur, o = this.live(); if (m === o) return;
    const h = this.un[i] || (this.un[i] = { a: [], b: [], t: 0 }), n = Date.now();
    if (hard || n - h.t > 700 || !h.a.length) h.a.push(o); h.t = hard ? 0 : n; h.b = [];
    this.put(i, m);
  }
  put(i, m, cb) { this.lv = { i, m }; this.setState(s => ({ docs: s.docs.map((d, k) => k === i ? { ...d, m } : d) }), cb); }
  undo(back) {
    const i = this.state.cur, h = this.un[i], from = h && (back ? h.a : h.b); if (!from || !from.length) return;
    const o = this.live(), m = from.pop(), code = this.inCode(), v = this.viz; (back ? h.b : h.a).push(o); h.t = 0;
    const nodes = () => { const w = document.createTreeWalker(v, 5, n => n.nodeName === 'FIGURE' ? 2 : n.nodeType === 3 ? 1 : 3), r = []; while (w.nextNode()) r.push(w.currentNode); return r; };
    const end = (a, b) => { let k = 0; while (k < a.length && k < b.length && a[a.length - 1 - k] === b[b.length - 1 - k]) k++; return b.length - k; };
    const t0 = v && nodes().map(n => n.nodeValue).join(''), g = getSelection(), at = v && v.contains(g.anchorNode) ? (() => { const r = document.createRange(); r.setStart(v, 0); r.setEnd(g.anchorNode, g.anchorOffset); const f = r.cloneContents(); f.querySelectorAll('figure').forEach(x => x.remove()); return f.textContent.length; })() : 0;
    this.put(i, m, () => {
      if (code && this.ta) { this.ta.focus(); const p = end(o, m); this.ta.setSelectionRange(p, p); return; }
      if (!v) return; const N = nodes(), t1 = N.map(n => n.nodeValue).join(''); let p = t0 === t1 ? at : end(t0, t1); v.focus({ preventScroll: true });
      for (const n of N) { if (p <= n.length) { getSelection().collapse(n, p); return; } p -= n.length; }
    });
  }
  readViz(hard) {
    const v = this.viz; if (!v || !v.isConnected) return; // página fora da tela: o que está nela não vale como documento
    v.querySelectorAll('.tasks>li').forEach(li => { if (!li.querySelector(':scope>input')) { const b = document.createElement('input'); b.type = 'checkbox'; b.contentEditable = 'false'; b.setAttribute('aria-label', diz('Concluído')); li.prepend(b); } });
    if (v._b === null) { const d = document.createElement('div'); d.innerHTML = toHtml(v._a); v._b = toMd(d); }
    const m = junta(v._a, v._b, toMd(v)); v._md = m; this.save(m, hard);
  }
  // ---- página da pasta: pasta.md ao lado dela, ou index.md ou pasta.md dentro. A de dentro some da lista e abre pelo nome da pasta
  capas() {
    const D = this.state.docs; if (this.cp && this.cp.D === D) return this.cp;
    const sem = p => p.replace(/\.(md|markdown)$/i, ''), junto = new Map(D.map((d, i) => [sem(d.p), i])), solto = new Map(D.map((d, i) => [sem(d.p).toLowerCase(), i])), de = new Map(), pasta = new Map();
    D.forEach(d => {
      let q = dirOf(d.p);
      for (; q && !de.has(q); q = dirOf(q)) { const i = junto.get(q) ?? solto.get((q + '/index').toLowerCase()) ?? solto.get((q + '/' + q.split('/').pop()).toLowerCase()) ?? -1; de.set(q, i); if (i >= 0 && !junto.has(q)) pasta.set(D[i].p, q); }
    });
    return this.cp = { D, de, pasta };
  }
  rot(p) { const q = this.capas().pasta.get(p); return q ? q.split('/').pop() : nameOf(p); }
  onde(p) { return dirOf(this.capas().pasta.get(p) || p); }
  // ---- navegação entre arquivos
  find(l, from) {
    const docs = this.state.docs, base = from ?? this.path();
    if (l.w) { const n = l.w.split('#'), w = n[0].trim().toLowerCase(); let i = docs.findIndex(d => nameOf(d.p).toLowerCase() === w); if (i < 0) i = docs.findIndex(d => this.rot(d.p).toLowerCase() === w); return i < 0 ? null : { i, a: n[1] }; }
    const [u, a] = (l.u || '').split('#'); if (!u) return { i: docs.findIndex(d => d.p === base), a: a && dec(a) };
    const p = join(dirOf(base), dec(u)).toLowerCase(), f = p.replace(/\/+$/, ''); let i = docs.findIndex(d => { const q = d.p.toLowerCase(); return q === p || q === p + '.md'; });
    if (i < 0 && f) for (const [q, k] of this.capas().de) if (k >= 0 && q.toLowerCase() === f) i = k; // link para a pasta abre a página dela
    return i < 0 ? null : { i, a: a && dec(a) };
  }
  follow(l) {
    if (l.u && /^(https?:|mailto:)/i.test(l.u)) { window.open(l.u, '_blank', 'noopener'); return; }
    const r = this.find(l); if (r) { this.open(r.i, null, r.a); return; }
    const p = l.w ? join(dirOf(this.path()), l.w + '.md') : join(dirOf(this.path()), dec(l.u.split('#')[0])); this.setState({ ask: /\.(md|markdown)$/i.test(p) ? p : p + '.md' });
  }
  create(p) { const n = titulo(p); this.setState(s => ({ docs: [...s.docs, { p, m: '# ' + n + '\n' }], ask: null }), () => this.open(this.state.docs.length - 1)); }
  // ---- criar dentro de: dir é a pasta que recebe; filho de um documento fica na pasta com o mesmo nome dele
  making(kind, dir) {
    const closed = { ...this.state.closed }; let d = dir; while (d) { delete closed[d]; d = dirOf(d); }
    this.setState({ mk: { kind, dir }, pop: null, closed, fresh: null });
  }
  made(ok) {
    const m = this.state.mk, el = this.mkEl; if (!m || m.done) return; m.done = true; const s = this.state, dir = m.kind === 'dir';
    if (!ok) { this.setState({ mk: null }); return; }
    const n0 = (el ? el.value : '').replace(/[\\/:*?"<>|#]/g, ' ').replace(/\.(md|markdown)\s*$/i, '').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, '') || (dir ? diz('Nova pasta') : diz('Sem título'));
    const used = new Set(); s.docs.forEach(d => { used.add(d.p.toLowerCase()); if (dir) { let q = dirOf(d.p); while (q) { used.add(q.toLowerCase()); q = dirOf(q); } } }); s.dirs.forEach(d => used.add(d.toLowerCase()));
    const at = n => (m.dir ? m.dir + '/' : '') + n + (dir ? '' : '.md'); let k = 1, n = n0; while (used.has(at(n).toLowerCase())) n = n0 + ' ' + ++k;
    if (dir) { this.setState({ mk: null, dirs: [...s.dirs, at(n)], fresh: at(n) }); return; }
    this.create(at(n)); setTimeout(() => { const v = this.viz; if (v) { v.focus({ preventScroll: true }); let q = v.lastElementChild; if (!q || q.nodeName !== 'P') { q = document.createElement('p'); q.innerHTML = '<br>'; v.append(q); } getSelection().collapse(q, 0); this.sync(); } else if (this.ta) { this.ta.focus(); this.ta.setSelectionRange(this.ta.value.length, this.ta.value.length); } }, 30);
  }
  menuNew(e, dir) {
    const a = e.currentTarget.closest('.app').getBoundingClientRect(), b = e.currentTarget.getBoundingClientRect(), s = this.state; if (this.pop() === 'new' && s.nw && s.nw.dir === dir) { this.setState({ pop: null }); return; }
    const h = 118, y = b.bottom - a.top + 6; this.setState({ pop: 'new', mk: null, nw: { dir, x: Math.max(8, Math.min(b.left - a.left - 8, a.width - 218)), y: y + h > a.height ? b.top - a.top - h - 6 : y } });
  }
  leave() { const b = this.vb || this.cb; if (b) this.pos[this.state.cur] = b.scrollTop; this.unhover(); }
  open(i, line, anchor) {
    this.leave(); this.want = 0;
    this.setState(s => {
      const n = { cur: i, finding: false, q: '', head: 0, fmt: {}, ask: null, mk: null, fresh: null, home: false }, closed = { ...s.closed }; let d = dirOf(s.docs[i].p); while (d) { delete closed[d]; d = dirOf(d); } n.closed = closed;
      if (s.w < 820) n.side = false; if (i !== s.cur) { n.hist = [...s.hist.slice(0, s.hi + 1), i]; n.hi = n.hist.length - 1; } return n;
    }, () => { const hs = headings(this.md()), k = line != null ? hs.findIndex(h => h.line === line) : anchor ? hs.findIndex(h => slug(h.text) === slug(anchor)) : -1; if (k >= 0) this.go(k); });
  }
  step(d) { const s = this.state, i = s.hist[s.hi + d]; if (i == null) return; this.leave(); this.want = this.pos[i] || 0; this.setState({ hi: s.hi + d, cur: i, head: 0, fmt: {}, ask: null }); }
  links(i) { const d = this.state.docs[i], c = this.lc[i]; if (c && c.m === d.m) return c.l; return (this.lc[i] = { m: d.m, l: linksIn(d.m) }).l; }
  async load(list) {
    const F = [...list].filter(f => !/(^|\/)(\.[^/]+|node_modules)\//.test(f.webkitRelativePath)), md = F.filter(f => /\.(md|markdown)$/i.test(f.name)); if (!F.length) return;
    if (!md.length) { this.setState({ note: diz('Nenhum arquivo .md nessa pasta.'), home: false }); return; }
    const cut = f => f.webkitRelativePath.split('/').slice(1).join('/') || f.name, docs = await Promise.all(md.map(async f => ({ p: cut(f), m: (await f.text()).replace(/^\ufeff/, '').replace(/\r\n?/g, '\n') })));
    docs.sort((a, b) => a.p.localeCompare(b.p, LOCAL, { numeric: true })); this.assets = {};
    F.forEach(f => { if (/\.(png|jpe?g|gif|webp|svg|avif)$/i.test(f.name)) this.assets[cut(f)] = URL.createObjectURL(f); });
    let cur = docs.findIndex(d => /^(início|inicio|index|readme|home)\.md$/i.test(d.p)); if (cur < 0) cur = Math.max(0, docs.findIndex(d => !d.p.includes('/')));
    const closed = {}; if (docs.length > 60) docs.forEach(d => { const k = dirOf(d.p); if (k) closed[k] = true; });
    this.un = {}; this.pos = {}; this.lc = {}; this.lv = null; this.cur_ = -1; if (this.viz) this.viz._i = -1;
    this.setState({ docs, cur, hist: [cur], hi: 0, closed, dirs: [], mk: null, fresh: null, root: md[0].webkitRelativePath.split('/')[0] || (docs.length > 1 ? diz('Arquivos') : nameOf(docs[0].p)), head: 0, ask: null, note: null, home: false });
  }
  recents() {
    const s = this.state, D = 'M2.500 15V5.500A1.500 1.500 0 0 1 4 4h3.500l2 2H16a1.500 1.500 0 0 1 1.500 1.500V15a1.500 1.500 0 0 1-1.500 1.500H4A1.500 1.500 0 0 1 2.500 15zM2.500 8.500h15', F = 'M11.500 2.500H6A1.500 1.500 0 0 0 4.500 4v12A1.500 1.500 0 0 0 6 17.500h8a1.500 1.500 0 0 0 1.500-1.500V6.500zM11.500 2.500v4h4M7.500 10.500h5M7.500 13.500h3.500';
    const was = [...s.hist].reverse(), more = [diz('Viagens/Roteiro/Dia 2.md'), diz('Notas/Lista de leitura.md'), diz('Notas/Mais do Markdown.md'), diz('Início§documento') + '.md'].map(p => s.docs.findIndex(d => d.p === p)), n = s.docs.length;
    return [{ d: D, name: s.root, sub: conta(n, '{0} documento', '{0} documentos'), run: () => this.setState({ home: false }) }, ...[...new Set([...was, ...more])].filter(i => s.docs[i]).slice(0, 5).map(i => ({ d: F, name: this.rot(s.docs[i].p), sub: [s.root, ...this.onde(s.docs[i].p).split('/').filter(Boolean)].join(' / '), run: () => this.open(i) }))];
  }
  trocarIdioma(id) { let v = {}; try { v = JSON.parse(localStorage.getItem('lauda') || '{}'); } catch (e) { } v.idioma = id; localStorage.setItem('lauda', JSON.stringify(v)); location.reload(); }
  rows() {
    const s = this.state, C = this.capas(), out = [], node = () => ({ d: {}, f: [] }), root = node(), at = d => { let n = root; d.split('/').filter(Boolean).forEach(x => { n = n.d[x] || (n.d[x] = node()); }); return n; }, m = s.mk;
    s.docs.forEach((d, i) => { const n = at(dirOf(d.p)); if (!C.pasta.has(d.p)) n.f.push(i); }); s.dirs.forEach(at); if (m) at(m.dir);
    const flip = p => () => this.setState({ closed: { ...s.closed, [p]: !s.closed[p] } });
    const row = o => out.push({ row: true, inp: false, turn: o.shut ? 'none' : 'rotate(90deg)', chev: !o.so && (o.dir || o.kids), exp: !o.so && (o.dir || o.kids) ? !o.shut : undefined, chevLabel: o.shut ? diz('Mostrar o que está em {0}', o.name) : diz('Esconder o que está em {0}', o.name), addLabel: diz('Criar dentro de {0}', o.name), ...o, cls: 'rw' + (o.dir ? ' dir' : '') + (o.pg ? ' pg' : '') + (o.on ? ' on' : '') + (o.p === s.fresh ? ' fr' : ''), adCls: 'ad pop' + (this.pop() === 'new' && s.nw && s.nw.dir === o.p && o.dir ? ' op' : ''), style: { marginTop: o.dir && !o.lv ? 10 : 0, minHeight: o.dir ? 30 : 34, paddingLeft: o.lv * 16 + (!o.so && (o.dir || o.kids) ? 0 : 24) } });
    const input = (k, lv) => out.push({ row: false, inp: true, hint: k === 'dir' ? diz('Nome da pasta') : diz('Nome do documento'), style: { marginLeft: 16 + lv * 16, marginTop: 2, marginBottom: 2 } });
    const walk = (n, pre, lv) => {
      const here = m && m.dir === pre.slice(0, -1), mine = {};
      n.f.forEach(i => { const name = nameOf(s.docs[i].p), p = pre + name, sub = mine[name] ? null : n.d[name], on = i === s.cur, shut = !!s.closed[p]; mine[name] = 1; row({ name, p, lv, on, kids: !!sub, shut, cur: on ? 'page' : undefined, run: () => this.open(i), flip: flip(p), add: () => this.making('doc', p) }); if (sub && !shut) walk(sub, p + '/', lv + 1); });
      if (here && m.kind === 'doc') input('doc', lv);
      Object.keys(n.d).filter(k => !mine[k]).forEach(k => { const p = pre + k, i = C.de.get(p) ?? -1, pg = i >= 0, on = pg && i === s.cur, so = pg && !n.d[k].f.length && !Object.keys(n.d[k].d).length && !(m && m.dir === p), shut = !so && !!s.closed[p]; row({ dir: true, pg, so, on, cur: on ? 'page' : undefined, name: k, p, lv, shut, run: pg ? () => this.open(i) : flip(p), flip: flip(p), add: e => this.menuNew(e, p) }); if (!shut) walk(n.d[k], p + '/', lv + 1); });
      if (here && m.kind === 'dir') input('dir', lv);
    }; walk(root, '', 0); return out;
  }
  go(k) {
    const h = headings(this.md())[k]; if (!h) return;
    const to = (box, el) => { if (box && el) box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - 32; };
    if (this.viz) { const q = this.viz.querySelectorAll('h1,h2,h3')[k], D = q && q.closest('details'); if (D) D.open = true; to(this.vb, q); }
    if (this.hl) to(this.cb, this.hl.children[h.line]);
    clearTimeout(this.tm); this.lock = true; this.tm = setTimeout(() => { this.lock = false; }, 150);
    this.setState({ head: k });
  }
  scrolled(who) {
    if (this.lock) return;
    const a = who === 'viz' ? this.vb : this.cb, b = who === 'viz' ? this.cb : this.vb; if (!a || (b && this.over !== who)) return;
    if (b) b.scrollTop = a.scrollTop / Math.max(1, a.scrollHeight - a.clientHeight) * (b.scrollHeight - b.clientHeight);
    const top = a.getBoundingClientRect().top + 90; let k = 0;
    const els = who === 'viz' ? [...this.viz.querySelectorAll('h1,h2,h3')] : headings(this.md()).map(h => this.hl.children[h.line]);
    els.forEach((e, i) => { if (e && e.getBoundingClientRect().top <= top) k = i; });
    if (k !== this.state.head) this.setState({ head: k });
  }
  // ---- tabela: alças na borda, barra de ações e barras de "mais"
  hover(e) {
    const v = this.viz, T = e.target; if (!v || !T.closest || T.closest('.tc,.cpy,.pop') || e.buttons) return; const pre = T.closest('.doc pre');
    if (pre !== this.cpEl) { this.cpEl = pre; if (pre) { const w = this.wrap.getBoundingClientRect(), b = pre.getBoundingClientRect(); this.setState({ cp: { x: w.right - b.right + 9, y: b.top - w.top + 9, lang: pre.dataset.fm ? null : diz('Linguagem') } }); } else if (this.state.cp) this.setState({ cp: null }); }
    const cell = T.closest('td,th'), x = e.clientX, y = e.clientY; let t = cell && cell.closest('table'), r, c;
    if (t && v.contains(t)) { r = cell.parentNode.rowIndex; c = cell.cellIndex; }
    else {
      t = this.tb && this.tb.t; if (!t) return; const b = t.getBoundingClientRect();
      if (!v.contains(t) || x < b.left - 34 || x > b.right + 24 || y < b.top - 34 || y > b.bottom + 24) { this.unhover(); return; }
      ({ r, c } = this.tb); const at = (L, f) => { const k = L.findIndex(f); return k < 0 ? L.length - 1 : k; };
      if (x < b.left) r = at([...t.rows], q => y < q.getBoundingClientRect().bottom); if (y < b.top) c = at([...t.rows[0].cells], q => x < q.getBoundingClientRect().right);
    }
    const b = t.getBoundingClientRect(), near = y > b.bottom - 12 ? 'b' : x > b.right - 12 ? 'r' : '';
    if (this.tb && this.tb.t === t && this.tb.r === r && this.tb.c === c && this.tb.near === near && !this.state.open) return; this.tb = { t, r, c, near }; this.place(); if (this.state.open) this.setState({ open: null, act: null, hot: null });
  }
  unhover() { this.tb = null; if (this.state.tb) this.setState({ tb: null, hot: null, open: null, act: null }); }
  place() {
    const { t, r, c, near } = this.tb; if (!this.wrap || !this.viz.contains(t) || !t.rows[r] || !t.rows[0].cells[c]) { this.unhover(); return; }
    const w = this.wrap.getBoundingClientRect(), a = t.getBoundingClientRect(), b = t.rows[r].getBoundingClientRect(), d = t.rows[0].cells[c].getBoundingClientRect();
    this.setState({ hot: null, tb: { L: a.left - w.left, T: a.top - w.top, W: a.width, H: a.height, y: b.top - w.top, h: b.height, x: d.left - w.left, w: d.width, ww: w.width, r, c, near } });
  }
  // mostra na página o que a ação vai fazer: linha azul onde entra, área vermelha no que sai
  aim(k, at) {
    if (!k || !at || !this.wrap || !this.viz || !this.viz.contains(at.t)) { this.setState({ act: null, hot: null }); return; }
    const { t, r, c } = at, R = t.rows[r], C = t.rows[0].cells[c]; if (!R || !C) return;
    const w = this.wrap.getBoundingClientRect(), a = t.getBoundingClientRect(), b = R.getBoundingClientRect(), d = C.getBoundingClientRect(), L = a.left - w.left, T = a.top - w.top, col = /^(left|right|col)/.test(k), del = /-$/.test(k), g = 14, s = 3;
    const line = (x, y, W, H) => ({ left: x, top: y, width: W, height: H, borderRadius: 3, background: 'var(--act)' });
    const hot = k === 'up' || k === 'down' ? line(L, (k === 'up' ? b.top : b.bottom) - w.top - 1.5, a.width, 3) : k === 'left' || k === 'right' ? line((k === 'left' ? d.left : d.right) - w.left - 1.5, T, 3, a.height)
      : { ...(k === 'del-' ? { left: L, top: T, width: a.width, height: a.height, borderRadius: g } : col ? { left: d.left - w.left, top: T, width: d.width, height: a.height, borderRadius: [c ? s : g, c < R.cells.length - 1 ? s : g, c < R.cells.length - 1 ? s : g, c ? s : g].map(x => x + 'px').join(' ') } : { left: L, top: b.top - w.top, width: a.width, height: b.height, borderRadius: [r ? s : g, r ? s : g, r < t.rows.length - 1 ? s : g, r < t.rows.length - 1 ? s : g].map(x => x + 'px').join(' ') }), background: 'color-mix(in srgb,' + (del ? 'var(--red) 14%' : 'var(--ac) 9%') + ',transparent)', boxShadow: 'inset 0 0 0 2px ' + (del ? 'var(--red)' : 'var(--act)') };
    this.setState({ act: k, hot });
  }
  tableOp(op, t, r, c, stay) {
    const to = cutTable(op, t, r, c), s = getSelection();
    this.last = 'viz'; this.viz.focus({ preventScroll: true }); s.collapse(to, 0); this.dress(); this.readViz(true);
    if (stay && t.isConnected) { this.tb = { t, near: stay.near, r: Math.min(stay.r, t.rows.length - 1), c: Math.min(stay.c, t.rows[0].cells.length - 1) }; this.place(); } else this.unhover(); this.sync();
  }
  tableBtns() {
    const b = this.state.tb, o = this.state.open; if (!b || !this.tb) return [];
    const { t } = this.tb, out = [], mx = b.x + b.w / 2, my = b.y + b.h / 2, none = () => { };
    const grip = (k, label, style) => { const f = () => { this.openAt = Date.now(); this.setState({ open: k, pin: { x: mx, y: my } }); this.aim(k, this.tb); }; out.push({ label, cls: 'tc gr ' + k, style, run: f, enter: f, leave: none }); };
    if (!o) { grip('col', diz('Ações da coluna'), { left: mx - 15, top: b.T - 6.5, width: 30, height: 13 }); grip('row', diz('Ações da linha'), { left: b.L - 6.5, top: my - 15, width: 13, height: 30 }); }
    if (!o && b.near === 'b') out.push({ label: diz('Nova linha no fim'), cls: 'tc bar', style: { left: b.L, top: b.T + b.H + 5, width: b.W, height: 16 }, run: () => this.tableOp('row+', t, t.rows.length, 0, { r: t.rows.length, c: b.c, near: 'b' }), enter: none, leave: none });
    if (!o && b.near === 'r') out.push({ label: diz('Nova coluna no fim'), cls: 'tc bar', style: { left: b.L + b.W + 5, top: b.T, width: 16, height: b.H }, run: () => this.tableOp('col+', t, 0, t.rows[0].cells.length, { r: b.r, c: 99, near: 'r' }), enter: none, leave: none });
    return out;
  }
  tool(k, at, run) { const d = TOPS[k], del = d.op.endsWith('-') || d.op === 'del'; return { k, label: d.n, short: d.s, ...TI[k], cls: (this.state.act === k ? 'on2' : '') + (del ? ' rm' : ''), tone: del ? 'var(--red)' : 'var(--act)', run: () => { const h = at(); if (h) run(d, h, k); }, enter: () => this.aim(k, at()), leave: () => this.aim(this.state.open, this.tb) }; }
  capsule() {
    const { tb: b, open: o, pin, act } = this.state; if (!b || !o || !this.tb) return { capOn: false, caps: [], capStyle: {}, tipOn: false, tipStyle: {}, tip: '' };
    const run = (d, h, k) => { this.tableOp(d.op, h.t, h.r + (d.r || 0), h.c + (d.c || 0), { r: h.r, c: h.c }); if (this.tb) this.aim(k, this.tb); }, W = 117, H = 38, col = o === 'col', w = col ? W : H, h = col ? H : W;
    const x = Math.max(2, Math.min(b.ww - w - 2, col ? pin.x - W / 2 : b.L + 7 - H)), y = col ? b.T + 7 - H : pin.y - W / 2, tip = TOPS[act];
    return { capOn: true, capName: col ? diz('Ações da coluna') : diz('Ações da linha'), caps: (col ? ['left', 'right', 'col-'] : ['up', 'down', 'row-']).map(k => { const b = this.tool(k, () => this.tb, run), early = ms => Date.now() - this.openAt < ms; return { ...b, move: () => { if (act !== k && !early(220)) b.enter(); }, run: () => { if (!early(320)) b.run(); } }; }), capStyle: { left: x, top: y, width: w, height: h, flexDirection: col ? 'row' : 'column', transformOrigin: col ? '50% 100%' : '100% 50%' }, capOut: () => { this.setState({ open: null }); this.aim(null); }, tipOn: !!tip, tip: tip ? tip.n : '', tipStyle: { left: Math.max(col ? 70 : 2, col ? x + w / 2 : x), top: y - 32, transform: col ? 'translateX(-50%)' : 'none' } };
  }
  // tabela sob o cursor no modo código: linhas a..b, linha r e coluna c
  codeAt() {
    const t = this.ta; if (!t) return null; const v = t.value, L = v.split('\n'), n = v.slice(0, t.selectionStart).split('\n').length - 1, bar = l => l != null && l.trim() && l.includes('|'); if (!bar(L[n]) || this.inFence() >= 0) return null;
    let a = n, b = n; while (a && bar(L[a - 1])) a--; while (bar(L[b + 1])) b++; if (!/^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(L[a + 1] || '')) return null;
    const x = v.slice(v.lastIndexOf('\n', t.selectionStart - 1) + 1, t.selectionStart), c = Math.max(0, (x.replace(/\\\|/g, '').match(/\|/g) || []).length - (/^\s*\|/.test(L[n]) ? 1 : 0));
    return { a, b, r: Math.max(0, n - a - (n > a ? 1 : 0)), c, L };
  }
  codeOp(d) {
    const h = this.codeAt(), t = this.ta; if (!h) return; const w = document.createElement('div'); w.innerHTML = toHtml(h.L.slice(h.a, h.b + 1).join('\n')); const T = w.querySelector('table'); if (!T) return;
    const c = Math.min(h.c, T.rows[0].cells.length - 1), to = cutTable(d.op, T, h.r + (d.r || 0), c + (d.c || 0)), r = to.parentNode.rowIndex, k = to.cellIndex, m = T.parentNode ? toMd(w).trim() : '', L0 = h.L.slice(0, h.a).join('\n').length + (h.a ? 1 : 0), L1 = h.L.slice(0, h.b + 1).join('\n').length;
    t.focus({ preventScroll: true }); t.setRangeText(m, L0, L1, 'start'); if (m) { const M = m.split('\n'), i = r ? r + 1 : 0; let p = L0 + M.slice(0, i).join('\n').length + (i ? 1 : 0), q = 0; for (let z = 0; z < M[i].length; z++) { if (M[i][z] === '|' && M[i][z - 1] !== '\\' && q++ === k) { p += z + 2; break; } } t.setSelectionRange(p, p); }
    this.save(t.value, true);
  }
  here() { const b = this.block(), x = b && b.closest('td,th'); return x ? { t: x.closest('table'), r: x.parentNode.rowIndex, c: x.cellIndex } : null; }
  // ---- edição
  inCode() { return this.ta && (!this.viz || document.activeElement === this.ta || (this.mode() === 'dividido' && this.last === 'code')); }
  block() { const s = getSelection(), v = this.viz; let n = s.rangeCount ? s.anchorNode : null; if (!n || !v || !v.contains(n) || n === v) return null; n = n.nodeType === 3 ? n.parentElement : n; const b = n.closest('li,h1,h2,h3,h4,h5,h6,p,blockquote,pre,td,th,figcaption,summary,div'); return b && b !== v && v.contains(b) ? b : null; }
  sync() {
    this.last = 'viz'; const b = this.block(), x = q => !!(b && b.closest(q)), cs = c => { try { return document.queryCommandState(c); } catch (e) { return false; } };
    const s = getSelection(), n = s.anchorNode && (s.anchorNode.nodeType === 3 ? s.anchorNode.parentElement : s.anchorNode), h = x('h1,h2,h3,h4,h5,h6'), q = b && b.closest('blockquote'), on = k => !!(n && n.closest && this.viz.contains(n) && n.closest(INS[k]));
    this.setState({ fmt: { h4: x('h4'), h5: x('h5'), h6: x('h6'), co: q ? q.dataset.c || null : null, mark: on('mark'), u: on('u'), sup: on('sup'), sub: on('sub'), kbd: on('kbd'), h1: x('h1'), h2: x('h2'), h3: x('h3'), b: !h && !x('th') && cs('bold'), i: cs('italic'), s: cs('strikeThrough'), code: !!(n && n.closest && n.closest('.doc code')), link: !!(n && n.closest && n.closest('.doc a')), ul: x('ul:not(.tasks)'), ol: x('ol'), task: x('.tasks'), q: x('blockquote:not([data-c])'), table: x('table') }, demo: false });
  }
  restore() {
    const s = getSelection(), v = this.viz;
    if (!this.rng && !v.contains(s.anchorNode) && this.vb) { const b = this.vb.getBoundingClientRect(), y = b.top + b.height / 2, k = [...v.children].filter(x => x.getBoundingClientRect().top < y).pop(); if (k) { this.rng = document.createRange(); this.rng.selectNodeContents(k); this.rng.collapse(false); } }
    v.focus({ preventScroll: true }); if (this.rng && v.contains(this.rng.startContainer)) { s.removeAllRanges(); s.addRange(this.rng); } this.rng = null; this.tail();
  }
  tail() { const v = this.viz, s = getSelection(); if (!s.rangeCount || !v.contains(s.anchorNode) || s.anchorNode === v) { v.focus({ preventScroll: true }); const r = document.createRange(); r.selectNodeContents(this.endB()); r.collapse(false); s.removeAllRanges(); s.addRange(r); } }
  drop(html) {
    const v = this.viz, s = getSelection(), w = document.createElement('div'); w.innerHTML = html; const el = w.firstElementChild, a = s.anchorNode, C = a && v.contains(a) && (a.nodeType === 3 ? a.parentElement : a).closest('.fbody') || v, top = [...C.children].find(c => c.contains(a)), F = this.fns();
    if (!top || top === F) v.insertBefore(el, F); else if (/^(P|DIV)$/.test(top.nodeName) && !top.textContent.trim() && !top.querySelector('img')) top.replaceWith(el); else top.after(el);
    this.dress(); return el;
  }
  insert(k, a, b) {
    this.setState({ pop: null });
    if (this.lnkCode) { this.blockCode(k === 'table' ? tableMd(a, b) : '![' + b + '](' + a + ')'); return; }
    this.restore(); const el = this.drop(k === 'table' ? tableHtml(a, b) : figIm(b, a));
    if (k === 'table') getSelection().collapse(el.rows[0].cells[0], 0);
    el.scrollIntoView({ block: 'center' }); this.readViz(true); if (k === 'table') this.sync();
  }
  blockCode(x) {
    const t = this.ta, v = t.value; let at = v.indexOf('\n', t.selectionEnd); if (at < 0) at = v.length; const ls = v.lastIndexOf('\n', at - 1) + 1, blank = !v.slice(ls, at).trim();
    t.setRangeText((blank ? (ls > 1 && v[ls - 2] !== '\n' ? '\n' : '') : '\n\n') + x + (v[at + 1] && v[at + 1] !== '\n' ? '\n' : '') + (at === v.length ? '\n' : ''), at, at, 'end'); t.focus(); this.save(t.value, true);
  }
  addImages(files) {
    const F = [...files].filter(f => /^image\//.test(f.type)); if (!F.length) return false;
    const d = dirOf(this.path());
    F.forEach(f => { const x = (f.name || 'imagem.png').match(/^(.*?)(\.\w+)?$/); let n = 'imagens/' + x[1] + (x[2] || '.png'), k = 1; while (this.assets[join(d, n)]) n = 'imagens/' + x[1] + '-' + ++k + (x[2] || '.png'); this.assets[join(d, n)] = URL.createObjectURL(f); this.insert('image', encodeURI(n).replace(/[()]/g, c => c === '(' ? '%28' : '%29'), x[1].replace(/[-_]+/g, ' ')); });
    return true;
  }
  // tira a citação e deixa o que estava nela, com as linhas e os estilos: o que não é parágrafo nem lista vai junto para um parágrafo
  tiraCitacao(q) {
    const s = getSelection(), a = s.anchorNode, o = s.anchorOffset, P = []; let p = null;
    [...q.childNodes].forEach(c => { if (/^(P|DIV|UL|OL)$/.test(c.nodeName)) { p = null; P.push(c); } else { if (!p) { p = newP(); p.replaceChildren(); P.push(p); } p.append(c); } });
    if (!P.length) P.push(newP()); q.replaceWith(...P); if (this.viz.contains(a)) s.collapse(a, o); else s.collapse(P[0], 0);
  }
  // O navegador às vezes põe a lista dentro de um <p>, de um <span> com estilo ou de um <div> sem classe, ou um item direto dentro de outro.
  // Tira só o que ele criou: a página (.doc) e a seção (.fbody) têm classe e nunca saem.
  arrumaListas() {
    const v = this.viz, s = getSelection(), r = s.rangeCount && s.getRangeAt(0), sai = e => e && e !== v && v.contains(e) && !e.closest('figure') && (e.nodeName === 'P' || /^(SPAN|DIV)$/.test(e.nodeName) && !e.className);
    const ponto = (n, o) => { while (n.nodeType === 1 && n.childNodes.length) { const c = n.childNodes[o]; if (c) { n = c; o = 0; } else { n = n.lastChild; o = n.nodeType === 3 ? n.length : n.childNodes.length; } } return [n, o]; };
    const a = r && ponto(r.startContainer, r.startOffset), b = r && (r.collapsed ? a : ponto(r.endContainer, r.endOffset));
    v.querySelectorAll('span[style]:not([class])').forEach(e => { if (!e.closest('figure,.fx')) e.replaceWith(...e.childNodes); });
    v.querySelectorAll('ul,ol').forEach(l => { while (sai(l.parentElement)) { const p = l.parentElement; p.replaceWith(...p.childNodes); } });
    [...v.querySelectorAll('li>li')].reverse().forEach(l => { const p = l.parentElement; while (l.nextSibling) l.append(l.nextSibling); p.after(l); });
    if (a && v.contains(a[0]) && v.contains(b[0])) s.setBaseAndExtent(...a, ...b);
  }
  fmtViz(k, url) {
    const v = this.viz, s = getSelection(), ex = (c, a) => document.execCommand(c, false, a); this.tail();
    const b = this.block(), t = s.toString(), li = b && b.closest('li');
    if (b && b.closest('figure')) return; if (/^(h\d|q|ul|ol|task)$/.test(k) && b && b.closest('summary,.cm,.fns,pre')) return;
    if (k === 'b') ex('bold'); else if (k === 'i') ex('italic'); else if (k === 's') ex('strikeThrough');
    else if (/^h\d$/.test(k)) { if (b && b.closest('table')) return; if (li) ex(li.parentElement.nodeName === 'OL' ? 'insertOrderedList' : 'insertUnorderedList'); ex('formatBlock', b && b.closest(k) ? 'P' : k.toUpperCase()); }
    else if (k === 'q') { const q = b && b.closest('blockquote'); if (b && b.closest('table')) return; if (q) this.tiraCitacao(q); else ex('formatBlock', 'BLOCKQUOTE'); }
    else if (k === 'ul' || k === 'task' || k === 'ol') {
      if (b && b.closest('table')) return; const u = li && li.closest('ul'), antes = () => { const q = this.block(); if (!q || !s.isCollapsed) return [null, 0]; const z = document.createRange(); z.setStart(q, 0); z.setEnd(s.anchorNode, s.anchorOffset); return [q, z.toString().length]; }, at = antes()[1], tx = s.anchorNode.nodeValue, to = s.anchorOffset;
      if (k === 'ol') ex('insertOrderedList');
      else if (u && (k === 'task') !== (u.className === 'tasks')) { if (k === 'task') u.className = 'tasks'; else { u.removeAttribute('class'); u.querySelectorAll(':scope>li>input').forEach(i => i.remove()); } }
      else { if (u) u.querySelectorAll(':scope>li>input').forEach(i => i.remove()); ex('insertUnorderedList'); if (k === 'task') { const c = this.block(), n = c && c.closest('ul'); if (n) n.className = 'tasks'; } }
      this.arrumaListas();
      // o WebView2 leva o cursor para o começo do item: volta para onde estava
      const [q, o] = antes(); if (q && o < at) { const W = document.createTreeWalker(q, 4), N = []; while (W.nextNode()) N.push(W.currentNode); const T = N.filter(n => n.nodeValue === tx); let k = at; if (tx && T.length === 1) s.collapse(T[0], to); else for (const n of N) { if (k <= n.length) { s.collapse(n, k); break; } k -= n.length; } }
    }
    else if (k === 'code') ex('insertHTML', '<code>' + esc(t || diz('código')) + '</code>&nbsp;');
    else if (k === 'link') { ex('insertHTML', '<a href="' + esc(safe(url)) + '">' + esc(t || nameOf(dec(url))) + '</a>'); this.dress(); }
    this.readViz(true); this.sync();
  }
  fmtCode(k, url) {
    const t = this.ta, a = t.selectionStart, b = t.selectionEnd, v = t.value, s = v.slice(a, b), w = { b: '**', i: '*', s: '~~', code: '`' }[k];
    if (w) { t.setRangeText(w + s + w, a, b, 'end'); if (!s) t.selectionStart = t.selectionEnd = a + w.length; }
    else if (k === 'link') t.setRangeText('[' + (s || nameOf(dec(url))) + '](' + url + ')', a, b, 'end');
    else {
      const p = { h1: '# ', h2: '## ', h3: '### ', h4: '#### ', h5: '##### ', h6: '###### ', ul: '- ', ol: '1. ', task: '- [ ] ', q: '> ' }[k], st = v.lastIndexOf('\n', a - 1) + 1; let en = v.indexOf('\n', b); if (en < 0) en = v.length;
      t.setRangeText(v.slice(st, en).split('\n').map(l => { const c = l.replace(/^(#{1,6}\s|>\s?|[-*+]\s\[[ xX]\]\s|[-*+]\s|\d+\.\s)/, ''); return l === p + c ? c : p + c; }).join('\n'), st, en, 'end');
    }
    t.focus(); this.save(t.value, true);
  }
  // ---- "Mais opções": cada item no modo visual e no modo código
  more(k) {
    this.setState({ pop: null }); if (this.lnkCode) { this.moreCode(k); return; } this.restore(); this.moreViz(k);
  }
  after(el) { // põe o cursor no parágrafo seguinte
    let n = el.nextElementSibling; if (!n || n.className === 'fns' || !/^(P|H\d)$/.test(n.nodeName)) { n = newP(); el.after(n); } getSelection().collapse(n, 0); return n;
  }
  see(el) { const b = this.vb.getBoundingClientRect(), r = el.getBoundingClientRect(); if (r.top < b.top + 60 || r.bottom > b.bottom - 110) el.scrollIntoView({ block: 'center' }); }
  moreViz(k) {
    const v = this.viz, s = getSelection(), b = this.block(), txt = s.toString().replace(/\n+$/, ''), cell = b && b.closest('td,th'), inline = TAGOF[k];
    if (b && b.closest('figure')) { const f = b.closest('figure'); this.after(f); return this.moreViz(k); }
    if (inline) { if (b && b.closest('pre,.cm')) return; this.tagOp(k); this.readViz(true); this.sync(); return; }
    if (/^h\d$/.test(k)) { this.fmtViz(k); return; }
    if (CO[k]) {
      const q = b && b.closest('blockquote');
      if (q) { if (q.dataset.c === k) this.tiraCitacao(q); else Object.assign(q.dataset, { c: k, t: CO[k][0], i: CO[k][1] }); }
      else if (b && /^(P|DIV|H\d)$/.test(b.nodeName) && !b.closest('.fns,.cm') && b.textContent.trim()) { const w = document.createElement('div'); w.innerHTML = coHtml(k, '<p></p>'); const n = w.firstElementChild, a = s.anchorNode, o = s.anchorOffset; n.firstElementChild.append(...b.childNodes); b.replaceWith(n); if (n.contains(a)) s.collapse(a, o); else { s.selectAllChildren(n.firstElementChild); s.collapseToEnd(); } }
      else { const el = this.drop(coHtml(k, '<p><br></p>')); s.collapse(el.firstElementChild, 0); this.see(el); }
      this.dress(); this.readViz(true); this.sync(); return;
    }
    if (k === 'hr' || k === 'pb') { const el = this.drop(k === 'hr' ? '<hr>' : '<hr class="pb">'); this.after(el); this.see(el); }
    if (k === 'pre') { const one = b && txt && b.textContent.trim() === txt.trim() && !cell; if (txt && !one) s.deleteFromDocument(); const el = this.drop('<pre><code>' + esc(txt) + '\n</code></pre>'); if (one && b !== el && b.isConnected) b.remove(); s.collapse(el.firstChild.firstChild, txt.length); this.see(el); }
    if (k === 'cm') { if (txt) s.deleteFromDocument(); const el = this.drop('<div class="cm">' + (esc(txt).replace(/\n+/g, '<br>') || '<br>') + '</div>'); s.selectAllChildren(el); s.collapseToEnd(); this.see(el); }
    if (k === 'fold') {
      const r = s.rangeCount && s.getRangeAt(0), C = b && b.closest('.fbody') || v, T = txt && r ? [...C.children].filter(c => c.className !== 'fns' && r.intersectsNode(c)) : [], last = T[T.length - 1]; if (last) { s.collapse(last, last.childNodes.length); }
      const el = this.drop('<details class="fold" open><summary>' + diz('Título da seção') + '</summary><div class="fbody"></div></details>'), B = el.lastElementChild; B.append(...T.filter(c => c.isConnected && !c.contains(el))); if (!B.children.length) B.append(newP()); s.selectAllChildren(el.firstElementChild); this.see(el);
    }
    if (k === 'fn') { if (b && b.closest('pre,.cm,.fns')) return; this.addNote(); return; }
    if (k === 'fx') { const el = this.drop(figFx(txt.trim())); this.dress(); this.see(el); this.openFx(el, true); return; }
    if (k === 'fxi') { if (b && b.closest('pre,.cm')) return; const r = s.getRangeAt(0), w = document.createElement('div'); w.innerHTML = '<span class="fx" contenteditable="false" data-src="' + esc(txt.trim()) + '"></span>'; const el = w.firstChild; r.deleteContents(); r.insertNode(el); this.fxDraw(el); this.openFx(el, true); return; }
    this.dress(); this.readViz(true); this.sync();
  }
  tagOp(k) { // liga ou desliga destaque, sublinhado, sobrescrito, subscrito e tecla
    const v = this.viz, s = getSelection(), r = s.getRangeAt(0), at = n => n.nodeType === 3 ? n.parentElement : n, was = at(r.startContainer).closest(INS[k]);
    if (was && v.contains(was)) { const a = was.firstChild, z = was.lastChild; was.replaceWith(...was.childNodes); if (a) { const q = document.createRange(); q.setStartBefore(a); q.setEndAfter(z); if (r.collapsed) q.collapse(false); s.removeAllRanges(); s.addRange(q); } return; }
    const mk = () => document.createElement(TAGOF[k]);
    if (r.collapsed) { const e = mk(); e.textContent = { sup: '2', sub: '2', kbd: MAC ? '⌘' : 'Ctrl' }[k] || 'texto'; r.insertNode(e); s.selectAllChildren(e); return; }
    const W = document.createTreeWalker(v, 4), T = []; while (W.nextNode()) { const n = W.currentNode; if (r.intersectsNode(n) && n.nodeValue.trim() && !at(n).closest('pre,.cm,[contenteditable=false]')) T.push(n); }
    const by = new Map(); T.forEach(n => { const p = at(n).closest('li,h1,h2,h3,h4,h5,h6,p,blockquote,td,th,figcaption,summary,div'); by.set(p, [...(by.get(p) || []), n]); }); const made = [];
    by.forEach(L => { const q = document.createRange(), a = L[0], z = L[L.length - 1]; q.setStart(a, a === r.startContainer ? r.startOffset : 0); q.setEnd(z, z === r.endContainer ? r.endOffset : z.length); if (q.collapsed) return; const e = mk(); e.append(q.extractContents()); e.querySelectorAll(INS[k]).forEach(x => x.replaceWith(...x.childNodes)); q.insertNode(e); [e.previousSibling, e.nextSibling].forEach(x => x && x.nodeType === 1 && !x.textContent && !x.matches('br,input,img') && x.remove()); made.push(e); });
    if (made.length) { const q = document.createRange(); q.setStart(made[0], 0); q.setEnd(made[made.length - 1], made[made.length - 1].childNodes.length); s.removeAllRanges(); s.addRange(q); }
  }
  addNote() {
    const v = this.viz, s = getSelection(), r = s.getRangeAt(0), ids = new Set([...v.querySelectorAll('[data-f]')].map(e => e.dataset.f)); let n = 1; while (ids.has('' + n)) n++;
    const w = document.createElement('i'); w.innerHTML = noteRef('' + n); const ref = w.firstChild; r.collapse(false); r.insertNode(ref);
    let F = this.fns(); if (!F) { F = document.createElement('section'); F.className = 'fns'; v.append(F); } const p = newP(); p.dataset.f = '' + n; F.append(p); this.dress(); this.notes(true); this.readViz(true); s.collapse(p, 0); p.scrollIntoView({ block: 'center' }); this.sync();
  }
  toNote(f, back) { const v = this.viz, el = back ? v.querySelector('.fnr[data-f="' + CSS.escape(f) + '"]') : [...(this.fns() || { children: [] }).children].find(p => p.dataset.f === f); if (!el) return; v.focus({ preventScroll: true }); const s = getSelection(); if (back) { let n = el.nextSibling; if (!n || n.nodeType !== 3) { n = document.createTextNode(''); el.after(n); } s.collapse(n, 0); } else { const b = el.querySelector('.fnb'); const q = document.createRange(); q.selectNodeContents(el); if (b) q.setEndBefore(b); q.collapse(false); s.removeAllRanges(); s.addRange(q); } el.scrollIntoView({ block: 'center' }); el.classList.remove('fl1'); void el.offsetWidth; el.classList.add('fl1'); }
  moreCode(k) {
    const t = this.ta, v = t.value, a = t.selectionStart, b = t.selectionEnd, sel = v.slice(a, b), tag = { mark: 'mark', u: 'ins', sup: 'sup', sub: 'sub', kbd: 'kbd' }[k], put = (l, r) => { t.setRangeText(l + sel + r, a, b, 'end'); t.focus(); t.setSelectionRange(a + l.length, a + l.length + sel.length); this.save(t.value, true); };
    if (/^h\d$/.test(k)) { this.fmtCode(k); return; } if (tag) { put('<' + tag + '>', '</' + tag + '>'); return; } if (k === 'fxi') { put('$', '$'); return; }
    if (k === 'fn') { let n = 1; while (v.includes('[^' + n + ']')) n++; const m = v.slice(0, b) + '[^' + n + ']' + v.slice(b).replace(/\s*$/, ''), e = m + (/\n\[\^[^\]\n]+\]:[^\n]*$/.test(m) ? '\n' : '\n\n') + '[^' + n + ']: '; t.value = e + '\n'; t.focus(); t.setSelectionRange(e.length, e.length); this.save(t.value, true); t.scrollTop = t.scrollHeight; if (this.cb) this.cb.scrollTop = this.cb.scrollHeight; return; }
    const body = sel.replace(/^\n+|\n+$/g, ''), X = { hr: ['---', '', ''], pb: [PBMD, '', ''], pre: ['```\n', body, '\n```'], fx: ['$$\n', body, '\n$$'], cm: ['<!-- ', body, ' -->'], fold: ['<details>\n<summary>', diz('Título da seção'), '</summary>\n\n' + (body || diz('Texto')) + '\n\n</details>'] }[k] || ['> [!' + k + ']\n> ', body.replace(/\n/g, '\n> '), ''];
    if (body && k !== 'hr' && k !== 'pb') t.setRangeText('', a, b, 'start'); const x = X.join(''); this.blockCode(x); const i = t.value.lastIndexOf(x, t.selectionEnd); if (i >= 0 && k !== 'hr' && k !== 'pb') t.setSelectionRange(i + X[0].length, i + X[0].length + X[1].length);
  }
  setLang(id, name) { const p = this.lgEl; this.setState({ pop: null }); if (!p || !p.isConnected) return; const c = p.querySelector('code'), x = p.cloneNode(true); x.querySelectorAll('br').forEach(b => b.replaceWith('\n')); const t = x.textContent.replace(/\n$/, ''); if (id) { p.dataset.lang = id; p.dataset.n = name; } else { delete p.dataset.lang; delete p.dataset.n; } c.innerHTML = paint(t, id) + '\n'; this.readViz(true); }
  pickLang() { const p = this.cpEl; if (!p) return; const w = this.wrap.getBoundingClientRect(), b = p.getBoundingClientRect(); this.lgEl = p; this.setState({ pop: this.pop() === 'lang' ? null : 'lang', lg: { x: Math.max(8, w.right - b.right + 9), y: b.top - w.top + 42 } }); }
  inFence() { const t = this.ta, n = t ? t.value.slice(0, t.selectionStart).split('\n').length - 1 : -1; return this.fences(this.live()).findIndex(f => n >= f.a && n <= f.b); }
  run(k, e) {
    if (['link', 'table', 'image', 'mm', 'more'].includes(k)) {
      const s = getSelection(); this.lnkCode = !!this.inCode(); this.rng = !this.lnkCode && s.rangeCount && this.viz.contains(s.anchorNode) ? s.getRangeAt(0).cloneRange() : null;
      if (k === 'link') this.setState({ linking: true, pop: null });
      else if (k === 'mm' && this.lnkCode && this.inFence() >= 0) this.openDg(this.inFence());
      else { const kb = e && e.detail === 0; this.setState({ pop: this.pop() === k ? null : k, gr: kb ? 1 : 0, gc: kb ? 1 : 0 }, () => { if (kb && this.popEl) { const b = this.popEl.querySelector('button'); b && b.focus(); } }); }
      return;
    }
    this.setState({ pop: null }); this.inCode() ? this.fmtCode(k) : this.fmtViz(k);
  }
  applyLink(to) {
    const u = to || (this.lk ? this.lk.value.trim() : ''); this.setState({ linking: false, lq: '' }); if (!u) return;
    const url = to || encodeURI(dec(/^[\w-]+(\.[\w-]+)+(\/|$)/.test(u) && !/\.md$/i.test(u) ? 'https://' + u : u)).replace(/[()]/g, '');
    if (this.lnkCode) { this.fmtCode('link', url); return; } this.restore(); this.fmtViz('link', url);
  }
  vizKey(e) {
    const T = e.target;
    if (T.nodeName === 'BUTTON') return;
    const c = mod(e), K = e.key.toLowerCase();
    if (c && (K === 'z' || K === 'y')) { e.preventDefault(); this.undo(K === 'z' && !e.shiftKey); return; }
    if (c && (K === 'b' || K === 'i')) { e.preventDefault(); this.fmtViz(K); return; }
    const s = getSelection(), b = this.block(); if (!b) return; const cell = b.closest('td,th'), cap = b.closest('figcaption');
    if (cap && e.key === 'Enter') { e.preventDefault(); const f = cap.closest('figure'); let n = f.nextElementSibling; if (!n || n.nodeName !== 'P') { n = document.createElement('p'); n.innerHTML = '<br>'; f.after(n); } this.viz.focus({ preventScroll: true }); s.collapse(n, 0); return; }
    if (cell && (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey))) {
      e.preventDefault(); const t = cell.closest('table'), A = [...t.querySelectorAll('th,td')], n = A[e.key === 'Tab' ? A.indexOf(cell) + (e.shiftKey ? -1 : 1) : A.indexOf(cell) + t.rows[0].cells.length];
      if (n) { s.selectAllChildren(n); if (!n.textContent) s.collapse(n, 0); } else if (!e.shiftKey) { const k = cell.cellIndex; this.tableOp('row+', t, t.rows.length, 0); if (e.key === 'Enter') s.collapse(t.rows[t.rows.length - 1].cells[k], 0); } return;
    }
    if (!s.isCollapsed || cap) return;
    const pre = b.closest('pre'), nb = pre || b.closest('.cm,blockquote,summary'), r0 = s.getRangeAt(0), left = el => { const r = document.createRange(); r.setStart(el, 0); r.setEnd(s.anchorNode, s.anchorOffset); return r.toString(); };
    if (e.key === 'Backspace' && nb && !nb.textContent.trim() && !(pre && nb.textContent.length > 1)) { e.preventDefault(); const D = nb.nodeName === 'SUMMARY' ? nb.parentElement : nb, B = D.querySelector(':scope>.fbody'), P = B && B.textContent.trim() ? [...B.children] : [newP()]; D.replaceWith(...P); s.collapse(P[0], 0); this.dress(); this.readViz(true); return; }
    if (pre && !pre.dataset.fm && e.key === 'Enter' && (c || e.shiftKey)) { e.preventDefault(); this.after(pre); this.readViz(true); return; }
    if (pre && (e.key === 'Enter' || e.key === 'Tab')) { e.preventDefault(); const z = document.createRange(); z.setStart(s.anchorNode, s.anchorOffset); z.setEnd(pre, pre.childNodes.length); const n = document.createTextNode(e.key === 'Tab' ? '  ' : z.toString() ? '\n' : '\n\n'); r0.insertNode(n); s.collapse(n, e.key === 'Tab' ? 2 : 1); this.readViz(); return; }
    if (b.nodeName === 'SUMMARY' || b.closest('summary')) { const D = b.closest('details'); if (e.key === 'Enter') { e.preventDefault(); D.open = true; const q = D.querySelector('.fbody').firstElementChild; s.collapse(q, 0); return; } if (e.key === ' ') { e.preventDefault(); document.execCommand('insertText', false, ' '); return; } }
    if (e.key === 'Enter' && !e.shiftKey && b.closest('.fns')) { e.preventDefault(); this.readViz(true); this.toNote(b.closest('p').dataset.f, true); return; }
    if (e.key === 'Enter' && !e.shiftKey && b.closest('.cm')) { e.preventDefault(); this.after(b.closest('.cm')); this.readViz(true); return; }
    if (e.key === 'Enter' && !e.shiftKey && b.nodeName === 'P' && !b.textContent.trim() && b.closest('.fbody') && !b.nextElementSibling && b.previousElementSibling) { e.preventDefault(); const D = b.closest('details'); b.remove(); this.after(D); this.readViz(true); return; }
    if (e.key === 'Enter' && !e.shiftKey && b.nodeName === 'P' && !b.closest('blockquote,.fns')) { const m = b.textContent.trim(), g = m.match(/^```(\w*)$/), k = /^(---|\*\*\*|___)$/.test(m) ? 'hr' : g ? 'pre' : m === '$$' ? 'fx' : null; if (k) { e.preventDefault(); b.innerHTML = '<br>'; s.collapse(b, 0); this.moreViz(k); if (g && g[1]) { const x = this.block(); this.lgEl = x && x.closest('pre'); this.setLang(g[1], LG[g[1].toLowerCase()] || g[1]); const y = this.lgEl; if (y) s.collapse(y.querySelector('code').firstChild, 0); } return; } }
    const el0 = s.anchorNode.nodeType === 3 ? s.anchorNode.parentElement : s.anchorNode, tg = el0.closest('mark,u,ins,sup:not(.fnr),sub,kbd,code');
    if (tg && !tg.closest('pre') && (e.key === 'ArrowRight' || (e.key === ' ' && /^(SUP|SUB|KBD)$/.test(tg.nodeName))) && left(tg).length === tg.textContent.length) { const n = tg.nextSibling; if (e.key === ' ' || !n || !n.textContent) { e.preventDefault(); const x = document.createTextNode('\u00a0'); tg.after(x); s.collapse(x, 1); this.readViz(); return; } }
    if (e.key === ' ' && /^(P|DIV)$/.test(b.nodeName) && !b.closest('blockquote')) {
      const r = document.createRange(); r.setStart(b, 0); r.setEnd(s.anchorNode, s.anchorOffset);
      const k = { '#': 'h1', '##': 'h2', '###': 'h3', '-': 'ul', '*': 'ul', '1.': 'ol', '>': 'q', '[]': 'task' }[r.toString()];
      if (k) { e.preventDefault(); s.removeAllRanges(); s.addRange(r); document.execCommand('delete'); this.fmtViz(k); }
    } else if (e.key === 'Enter' && b.closest('blockquote') && !e.shiftKey) {
      e.preventDefault(); const p = document.createElement('p'); p.innerHTML = '<br>'; b.closest('blockquote').after(p); s.collapse(p, 0); this.readViz();
    } else if (e.key === 'Enter' && /^H\d$/.test(b.nodeName)) setTimeout(() => { const n = this.block(); if (n && !n.textContent && /^(H\d|DIV)$/.test(n.nodeName)) document.execCommand('formatBlock', false, 'P'); }, 0);
  }
  vizClick(e) {
    const T = e.target; if (T.type === 'checkbox') { setTimeout(() => this.readViz(true), 0); return; }
    const a = T.closest('[data-a]'), f = a && a.closest('figure');
    if (f && a.dataset.a === 'del') { const p = document.createElement('p'); p.innerHTML = '<br>'; f.replaceWith(p); this.viz.focus({ preventScroll: true }); getSelection().collapse(p, 0); this.dress(); this.readViz(true); return; }
    if (f && a.dataset.a === 'fx') { this.openFx(f); return; } if (a && a.dataset.a === 'fnb') { this.toNote(a.closest('p').dataset.f, true); return; }
    const fx = T.closest('.fx'); if (fx) { this.openFx(fx); return; } const nr = T.closest('.fnr'); if (nr) { this.toNote(nr.dataset.f); return; }
    const sm = T.closest('summary'); if (sm) { e.preventDefault(); if (e.detail && e.clientX < sm.getBoundingClientRect().left + 34) sm.parentElement.open = !sm.parentElement.open; return; }
    const mm = T.closest('.mm'); if (mm) { this.openDg([...this.viz.querySelectorAll('.mm')].indexOf(mm)); return; }
    const l = T.closest('a'); if (l) { e.preventDefault(); this.follow(l.dataset.w ? { w: l.dataset.w } : { u: l.getAttribute('href') || '' }); }
  }
  vizInput(e) {
    this.last = 'viz'; 
    if (this.tb) this.unhover(); this.readViz();
  }
  hits() {
    const q = this.state.q.trim().toLowerCase(), r = [];
    this.state.docs.forEach((d, i) => {
      const n = this.rot(d.p), nm = d.p.toLowerCase().includes(q); if (nm) r.push({ name: n, sub: this.onde(d.p).replace(/\//g, ' / ') || this.state.root, i });
      if (!q || r.length > 40) return;
      const hs = headings(d.m); let fence = false;
      d.m.split('\n').forEach((l, k) => { if (/^```/.test(l)) fence = !fence; if (fence || SEP.test(l) || !l.toLowerCase().includes(q)) return; const t = plain(l).replace(/^(#+|>|[-*+](\s\[.\])?|\d+\.)\s*/, '').replace(/^\|\s*|\s*\|$/g, '').replace(/\s*\|\s*/g, ', '); if (t.toLowerCase().includes(q) && !(k === 0 && nm)) { const h = hs.filter(x => x.line <= k).pop(); r.push({ name: t, sub: n + (h && h.line !== k && h.lv > 1 ? ', ' + h.text : ''), i, line: h ? h.line : null }); } });
    });
    return r.slice(0, 9);
  }
  moreVals(pop, s) {
    const on = pop === 'more', slim = s.w < 640, f = s.fmt, go = k => () => this.more(k);
    return {
      popMore: on, moreStyle: { display: 'flex', flexDirection: slim ? 'column' : 'row', gap: slim ? 14 : 18, ...(slim ? { maxHeight: 'calc(100vh - 210px)', overflowY: 'auto' } : {}) }, moreL: { width: slim ? 'auto' : 272, flex: 'none' }, moreR: { width: slim ? 'auto' : 322, flex: 'none', boxSizing: 'border-box', ...(slim ? {} : { borderLeft: '1px solid var(--line)', paddingLeft: 18 }) },
      moreIns: on ? MORE.map(q => ({ label: q[1], d: q[2], hint: q[3], hintStyle: { fontSize: 13, color: 'var(--sub)', ...(/ /.test(q[3]) ? {} : { font: "500 12.500px 'JetBrains Mono', Consolas, monospace" }) }, tip: q[4], run: go(q[0]) })) : [],
      moreCo: on ? Object.keys(CO).map(k => ({ label: CO[k][0], i: CO[k][1], on: f.co === k, cls: f.co === k ? 'on' : '', dot: { width: 20, height: 20, flex: 'none', borderRadius: '50%', display: 'grid', placeItems: 'center', background: { NOTE: 'var(--ac)', TIP: '#12805C', IMPORTANT: '#7A4FD0', WARNING: '#B96A00', CAUTION: '#C8372D' }[k], color: '#fff', font: '700 12.500px/20px Inter, sans-serif' }, run: go(k) })) : [],
      moreTx: on ? MTX.map(q => ({ label: q[1], d: q[2], on: !!f[q[0]], cls: f[q[0]] ? 'on' : '', run: go(q[0]) })) : [],
      moreH: on ? [4, 5, 6].map(n => ({ t: diz('T{0}', n), label: diz('Título {0}', n), on: !!f['h' + n], cls: 'seg' + (f['h' + n] ? ' on' : ''), run: go('h' + n) })) : [],
      popFx: pop === 'fx' && !!s.fx, fxStyle: s.fx ? { position: 'absolute', zIndex: 4, left: s.fx.x, top: s.fx.y, width: s.fx.W, boxSizing: 'border-box', padding: 12, borderRadius: 16, background: 'var(--pop)', backdropFilter: 'blur(24px)', boxShadow: 'var(--sh)' } : {}, fxRows: s.fx && s.fx.big ? 3 : 1, fxSyms: FXB.map(q => ({ label: q[0], t: q[1], run: () => this.fxPut(q[2]) })), fxInput: e => this.fxType(e.target.value), fxOk: () => { this.fxGo = true; this.setState({ pop: null }); },
      fxKey: e => { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.fxGo = true; this.setState({ pop: null }); } if (e.key === 'Escape') { hush(e); if (this.fxEl) { this.fxEl.dataset.src = this.fxOld; this.fxDraw(this.fxEl); } this.setState({ pop: null }); } },
      popLang: pop === 'lang' && !!s.lg, lgStyle: s.lg ? { position: 'absolute', zIndex: 4, right: s.lg.x, top: s.lg.y, width: 348, maxWidth: 'calc(100% - 16px)', boxSizing: 'border-box', padding: 8, borderRadius: 14, background: 'var(--pop)', backdropFilter: 'blur(24px)', boxShadow: 'var(--sh)', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 2 } : {}, langs: pop === 'lang' ? LANGS.map(([id, label]) => { const x = this.lgEl && (this.lgEl.dataset.lang || ''), me = (id ? LG[x] || x : x) === (id ? label : ''); return { label, cls: me ? 'on' : '', run: () => this.setLang(id, label) }; }) : []
    };
  }
  renderVals() {
    const s = this.state, mode = this.mode(), wide = s.w >= 820, side = s.side ?? wide, md = this.md(), hs = headings(md), theme = this.theme(), pop = this.pop(), P = this.path(), Q = this.onde(P);
    const finding = s.finding ?? this.props.finding ?? false, code = mode !== 'visual', viz = mode !== 'codigo', split = mode === 'dividido';
    const outline = wide && (s.out ?? (s.w >= 1120 && !split)), hits = finding ? this.hits() : [], words = (plain(md).match(/[\p{L}\d]+(?:[-'][\p{L}\d]+)*/gu) || []).length;
    const look = s.look || { st: this.props.look || 'editorial', size: 2, w: 'm' }, mw = { n: 580, m: 680, l: 840 }[look.w];
    const T = (k, label, d, txt) => ({ k, label, d, txt, cls: s.fmt[k] || pop === k ? 'on' : '', run: e => this.run(k, e) });
    const uniq = L => { const seen = {}; return L.filter(x => x.key !== undefined && !seen[x.key] && (seen[x.key] = 1)); };
    const outs = outline ? uniq(this.links(s.cur).map(l => { const r = this.find(l); return r ? { key: r.i === s.cur ? undefined : 'd' + r.i, name: this.rot(s.docs[r.i].p), color: 'inherit', go: () => this.open(r.i, null, r.a) } : { key: 'x' + (l.w || l.u), name: diz('{0} (não existe)', nameOf(dec(l.w || l.u))), color: 'var(--sub)', go: () => this.follow(l) }; })) : [];
    const backs = outline ? s.docs.map((d, i) => i !== s.cur && this.links(i).some(l => { const r = this.find(l, d.p); return r && r.i === s.cur; }) ? { name: this.rot(d.p), go: () => this.open(i) } : null).filter(Boolean) : [];
    const linkDocs = s.linking && !/^https?:/i.test(s.lq || '') ? s.docs.map((d, i) => ({ d, i })).filter(({ d, i }) => i !== s.cur && d.p.toLowerCase().includes((s.lq || '').trim().toLowerCase())).slice(0, 5).map(({ d }) => ({ name: this.rot(d.p), sub: this.onde(d.p).replace(/\//g, ' / ') || s.root, run: () => this.applyLink(relTo(dirOf(P), d.p).replace(/[()]/g, c => c === '(' ? '%28' : '%29')) })) : [];
    const inCode = pop === 'table' && this.lnkCode ? this.codeAt() : null, here = pop === 'table' && viz && !this.lnkCode ? s.fmt.table ? this.here() || this.at : s.demo ? this.at : null : null; if (here) this.at = here;
    const act = (d, h, k) => { if (inCode) { this.codeOp(d); return; } if (this.viz.contains(h.t)) this.tableOp(d.op, h.t, h.r + (d.r || 0), h.c + (d.c || 0)); this.at = d.op === 'del' ? null : this.here(); if (d.op === 'del') this.setState({ pop: null }); this.aim(k, this.at); };
    const tool = k => this.tool(k, () => inCode ? { r: inCode.r, c: inCode.c } : this.at, act);
    return {
      ...this.refs_, theme, accent: this.props.accent ?? '#0A63D8', wide, side, scrim: side && !wide, title: this.rot(P), crumb: Q ? Q.split('/').join(' / ') + ' / ' : '', root: s.root, showCode: code, showViz: viz, outline, finding, query: s.q,
      sideCls: '', outCls: outline ? 'on' : '',
      sideStyle: { width: 248, flex: 'none', background: 'var(--side)', display: 'flex', flexDirection: 'column', borderRight: '1px solid var(--line)', boxSizing: 'border-box', ...(wide ? {} : { position: 'absolute', top: 0, bottom: 0, left: 0, zIndex: 5, boxShadow: 'var(--sh)' }) },
      rightStyle: { flex: wide ? '1 1 0' : 'none', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 2, minWidth: wide ? 200 : 0 },
      panesStyle: { position: 'relative', flex: 1, minWidth: 0, display: 'flex', flexDirection: wide ? 'row' : 'column' },
      codeStyle: { isolation: 'isolate', flex: '1 1 0', minWidth: 0, minHeight: 0, overflowY: 'auto', background: split ? 'var(--side)' : 'var(--bg)', [wide ? 'borderRight' : 'borderBottom']: split ? '1px solid var(--line)' : '0' },
      wrapStyle: { position: 'relative', maxWidth: mw, margin: '0 auto', padding: wide ? '44px 40px 140px' : '26px 24px 130px', '--fs': [15, 16, 17, 18.5, 20, 22][look.size] + 'px' }, look: look.st, eyebrow: (Q ? Q.split('/').join(' / ') + '  ·  ' : '') + diz('{0} min de leitura', Math.max(1, Math.round(words / 200))),
      teclaBusca: TC('K'), headStyle: { height: 52, flex: 'none', display: 'flex', alignItems: 'center', gap: 2, padding: '0 0 0 10px', boxShadow: s.down && viz && !code || code ? '0 1px 0 var(--line)' : 'none', transition: 'box-shadow .2s', position: 'relative', zIndex: 3 },
      popLook: pop === 'look', lookCls: pop === 'look' ? 'pop on' : 'pop', toggleLook: () => this.setState({ pop: pop === 'look' ? null : 'look' }), sizeLabel: Math.round([15, 16, 17, 18.5, 20, 22][look.size] / 17 * 100) + '%', smaller: () => this.setState({ look: { ...look, size: Math.max(0, look.size - 1) } }), bigger: () => this.setState({ look: { ...look, size: Math.min(5, look.size + 1) } }),
      looks: [['editorial', diz('Editorial'), "500 30px Newsreader, Georgia, serif"], ['moderno', diz('Moderno'), "700 27px Inter, sans-serif"], ['livro', diz('Livro'), "italic 500 30px Newsreader, Georgia, serif"]].map(([id, label, font]) => ({ label, on: look.st === id, cls: look.st === id ? 'on' : '', run: () => this.setState({ look: { ...look, st: id } }), aa: { font, height: 38, lineHeight: '38px' } })),
      widths: [['n', diz('Estreita')], ['m', diz('Média')], ['l', diz('Larga')]].map(([id, label]) => ({ label, on: look.w === id, cls: 'seg' + (look.w === id ? ' on' : ''), run: () => this.setState({ look: { ...look, w: id } }) })),
      popMm: pop === 'mm', kinds: pop === 'mm' ? KINDS.map(k => ({ ...k, run: () => this.newDg(k.tpl) })) : [],
      dgOpen: !!s.dg, dgSrc: s.dg ? s.dg.src : '', dgName: this.rot(P), dgDocs: s.dg ? s.docs.filter((d, i) => i !== s.cur).map(d => ({ name: this.rot(d.p), sub: this.onde(d.p).replace(/\//g, ' / '), url: relTo(dirOf(P), d.p) })) : null, dgChange: x => this.setDg(x), dgClose: () => this.closeDg(),
      home: s.home ?? !!this.props.home, goHome: () => { this.unhover(); this.setState({ home: true, pop: null, ask: null, note: null, side: wide ? s.side : false }); }, pickFile: () => this.mdf && this.mdf.click(),
      homeNew: () => { this.setState({ home: false, side: wide && s.side !== false ? s.side : true }); this.making('doc', ''); }, recents: (s.home ?? this.props.home) ? this.recents() : [],
      rows: this.rows(), pickDir: () => this.dir && this.dir.click(), onDir: e => { this.load(e.target.files); e.target.value = ''; },
      modes: [['visual', diz('Visual')], ['codigo', diz('Código')], ['dividido', diz('Dividido')]].map(([id, label]) => ({ label, on: mode === id, cls: 'seg' + (mode === id ? ' on' : ''), pick: () => { this.last = null; this.unhover(); this.setState({ mode: id, linking: false, pop: null, fmt: {} }, () => { this.over = id === 'codigo' ? 'code' : 'viz'; this.scrolled(this.over); }); } })),
      heads: hs.map((h, i) => ({ ...(x => x ? { num: x[1], hasNum: true, text: x[2] } : { num: '', hasNum: false, text: h.text })(h.text.match(/^(\d+\.|\d+(?:\.\d+)+\.?)\s+(.+)$/)), pad: 10 + (h.lv - 1) * 12 + 'px', cls: i === s.head ? 'on' : '', go: () => this.go(i) })),
      outs, hasOuts: outs.length > 0, backs, hasBacks: backs.length > 0,
      stats: conta(words, '{0} palavra', '{0} palavras') + '\n' + diz('{0} min de leitura', Math.max(1, Math.round(words / 200))),
      tools: [T('h1', diz('Título 1'), '', diz('T1')), T('h2', diz('Título 2'), '', diz('T2')), T('h3', diz('Título 3'), '', diz('T3')),
        T('b', diz('Negrito ({0})', TC('B')), 'M6 4h5a3 3 0 0 1 0 6H6zM6 10h6a3 3 0 0 1 0 6H6z'), T('i', diz('Itálico ({0})', TC('I')), 'M9 4h5M6 16h5M12 4L8 16'), T('s', diz('Riscado'), 'M4 10h12M13.500 6.500C13 5 11.700 4 10 4 8 4 6.500 5 6.500 7c0 1 .5 1.800 1.300 2.300M6.300 13c.4 1.800 1.800 3 3.700 3 2.200 0 3.800-1.200 3.800-3.200'),
        T('code', diz('Código'), 'M7 6l-4 4 4 4M13 6l4 4-4 4'), T('link', diz('Link'), 'M8.500 11.500a3 3 0 0 0 4.300 0l3-3a3 3 0 0 0-4.300-4.300L10.500 5.200M11.500 8.500a3 3 0 0 0-4.300 0l-3 3a3 3 0 0 0 4.300 4.300l1-1'),
        T('ul', diz('Lista'), 'M8 5.500h9M8 10h9M8 14.500h9M4 5.500h.01M4 10h.01M4 14.500h.01'), T('ol', diz('Lista numerada'), 'M9 5.500h8M9 10h8M9 14.500h8M3.500 4.500L5 3.800V8M3.500 12.500c.3-1 2-1 2 .1 0 1-2 1.600-2 2.900h2.200'), T('task', diz('Tarefas'), 'M4 4h12v12H4zM7 10l2.200 2.200L13 8'),
        T('q', diz('Citação'), 'M8.500 6C6 6.500 4.500 8 4.500 11v2.500h4V10H6.300M16 6c-2.500.5-4 2-4 5v2.500h4V10h-2.200'), T('table', diz('Tabela'), 'M3.500 4.500h13v11h-13zM3.500 8.500h13M3.500 12h13M9 4.500v11'),
        T('image', diz('Imagem'), 'M3.500 4.500h13v11h-13zM3.500 13l3.700-3.700 3 3 2-2 4.300 4.300M12.800 7.700h.01'), T('mm', diz('Diagrama Mermaid'), 'M7.500 3.500h5v4h-5zM3 12.500h5v4H3zM12 12.500h5v4h-5zM10 7.500V10M5.500 12.500V10h9v2.500'), T('more', diz('Mais opções'), 'M5.300 10a.8.800 0 1 1-1.600 0 .8.800 0 0 1 1.600 0zM10.800 10a.8.800 0 1 1-1.600 0 .8.800 0 0 1 1.600 0zM16.300 10a.8.800 0 1 1-1.600 0 .8.800 0 0 1 1.600 0z')],
      ...this.moreVals(pop, s),
      hits: hits.map((h, k) => ({ ...h, cls: k === s.sel ? 'on' : '', go: () => this.open(h.i, h.line) })), noHits: finding && !hits.length,
      linking: !!s.linking, notLinking: !s.linking, keep: e => e.preventDefault(), applyLink: () => this.applyLink(), onLinkText: e => this.setState({ lq: e.target.value }),
      hasLinkDocs: linkDocs.length > 0, linkDocs,
      linkKey: e => { if (e.key === 'Enter') { e.preventDefault(); this.applyLink(); } if (e.key === 'Escape') { hush(e); this.setState({ linking: false, lq: '' }); } },
      popTable: pop === 'table', popImage: pop === 'image', gridLabel: s.gr ? conta(s.gr, '{0} linha', '{0} linhas') + ' × ' + conta(s.gc, '{0} coluna', '{0} colunas') : here || inCode ? diz('Nova tabela') : diz('Escolha o tamanho'),
      grid: pop === 'table' ? Array.from({ length: 100 }, (_, k) => { const r = (k / 10 | 0) + 1, c = k % 10 + 1; return { cls: 'cell' + (r <= s.gr && c <= s.gc ? ' on' : ''), label: diz('{0} por {1}', r, c), tab: r === Math.max(1, s.gr) && c === Math.max(1, s.gc) ? 0 : -1, over: () => this.setState({ gr: r, gc: c }), run: () => this.insert('table', r, c) }; }) : [],
      gridKey: e => { const d = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.key]; if (!d) return; e.preventDefault(); const f = x => Math.min(10, Math.max(1, x)), r = f(s.gr + d[0]), c = f(s.gc + d[1]), G = e.currentTarget; this.setState({ gr: r, gc: c }, () => { const b = G.querySelectorAll('button')[(r - 1) * 10 + c - 1]; b && b.focus(); }); },
      inTable: !!(here || inCode), tableOps: here || inCode ? [{ name: diz('Linha§tabela'), L: ['up', 'down', 'row-'].map(tool) }, { name: diz('Coluna'), L: ['left', 'right', 'col-'].map(tool) }] : [], tableDel: tool('del-'),
tmStyle: { display: 'flex', flexDirection: s.w < 556 ? 'column' : 'row', gap: 16, ...(s.w < 556 ? { maxHeight: 'calc(100vh - 190px)', overflowY: 'auto' } : {}) }, tmSide: { display: 'flex', flexDirection: 'column', boxSizing: 'border-box', width: 243, flex: 'none', ...(s.w < 556 ? { order: -1 } : { borderLeft: '1px solid var(--line)', paddingLeft: 14 }) },
      pickFile: () => this.file && this.file.click(), onFile: e => { this.addImages(e.target.files); e.target.value = ''; }, addUrl: () => { const u = this.urlEl && this.urlEl.value.trim(); if (u) this.insert('image', encodeURI(dec(safe(u))).replace(/[()]/g, c => c === '(' ? '%28' : '%29'), nameOf(dec(u)).replace(/\.\w+$/, '')); }, urlKey: e => { if (e.key === 'Enter') { e.preventDefault(); const u = e.target.value.trim(); if (u) this.insert('image', encodeURI(dec(safe(u))), nameOf(dec(u)).replace(/\.\w+$/, '')); } },
      tcs: this.tableBtns(), ...this.capsule(), hot: s.hot || {}, hasHot: !!s.hot && viz, tableMove: e => this.hover(e), tableOut: () => { this.unhover(); this.cpEl = null; if (s.cp) this.setState({ cp: null }); }, hasCp: !!s.cp, cpLang: s.cp && s.cp.lang || '', pickLang: () => this.pickLang(), cpText: s.cp && s.cp.ok ? diz('Copiado') : diz('Copiar'), cpStyle: s.cp ? { right: s.cp.x, top: s.cp.y } : {}, copy: e => this.copy(e),
      asking: !!(s.ask || s.note), askText: s.ask ? diz('“{0}” ainda não existe.', nameOf(s.ask)) : s.note, canCreate: !!s.ask, askYes: () => this.create(s.ask), askNo: () => this.setState({ ask: null, note: null }),
      down: e => { if (s.open && !e.target.closest('.tc')) this.unhover(); if (s.hot && pop && !e.target.closest('.pop')) this.aim(null); if ((pop || s.linking) && !e.target.closest('.pop,[role=toolbar]')) this.setState({ pop: null, linking: false, lq: '' }); },
      idiomaNome: DIC._nome, idiomas: Object.keys(IDIOMAS_).map(id => ({ id, nome: IDIOMAS_[id]._nome, on: id === IDIOMA })), mudaIdioma: e => this.trocarIdioma(e.target.value),
      toggleSide: () => { this.unhover(); this.setState({ side: !side }); }, toggleOut: () => { this.unhover(); this.setState({ out: !outline }); }, toggleTheme: () => this.setState({ theme: theme === 'dark' ? 'light' : 'dark' }),
      openFind: () => this.setState({ finding: true, q: '', sel: 0 }), closeFind: () => this.setState({ finding: false, q: '' }), onQuery: e => this.setState({ q: e.target.value, sel: 0 }),
      findKey: e => { const n = hits.length; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (n) this.setState({ sel: (s.sel + (e.key === 'ArrowDown' ? 1 : n - 1)) % n }); } if (e.key === 'Enter' && hits[s.sel]) { e.preventDefault(); this.open(hits[s.sel].i, hits[s.sel].line); } },
      onKey: e => { if (s.dg) return; if (s.home ?? this.props.home) { if (e.key === 'Escape' && s.home) { hush(e); this.setState({ home: false }); } return; } if (mod(e) && e.key.toLowerCase() === 'k') { e.preventDefault(); this.setState({ finding: true, q: '', sel: 0 }); } const lado = MAC ? e.metaKey && { '[': -1, ']': 1 }[e.key] : e.altKey && { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (lado) { e.preventDefault(); this.step(lado); } if (e.key === 'Escape' && (finding || pop || s.ask || s.note)) { hush(e); this.setState(finding ? { finding: false, q: '' } : { pop: null, ask: null, note: null }); } },
      back: () => this.step(-1), fwd: () => this.step(1), noBack: s.hi === 0, noFwd: s.hi >= s.hist.length - 1, backOp: s.hi === 0 ? .35 : 1, fwdOp: s.hi >= s.hist.length - 1 ? .35 : 1,
newDoc: () => this.making('doc', dirOf(P)), newTip: diz('Novo documento em {0}', dirOf(P) ? dirOf(P).split('/').join(' / ') : s.root), addRoot: e => this.menuNew(e, ''), rootCls: 'pop addr' + (pop === 'new' && s.nw && !s.nw.dir ? ' op' : ''),
      popNew: pop === 'new' && !!s.nw, newStyle: { position: 'absolute', zIndex: 7, boxSizing: 'border-box', width: 210, padding: 6, borderRadius: 13, background: 'var(--pop)', backdropFilter: 'blur(24px)', boxShadow: 'var(--sh)', display: 'flex', flexDirection: 'column', left: s.nw ? s.nw.x : 0, top: s.nw ? s.nw.y : 0 }, newIn: s.nw ? diz('Criar em {0}', s.nw.dir ? s.nw.dir.split('/').pop() : s.root) : '', newItems: s.nw ? [['doc', diz('Documento'), 'M12 3H6.500a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2V6.500zM12 3v3.500h3.500'], ['dir', diz('Pasta'), 'M2.500 15V5.500A1.500 1.500 0 0 1 4 4h3.500l2 2H16a1.500 1.500 0 0 1 1.500 1.500V15a1.500 1.500 0 0 1-1.500 1.500H4A1.500 1.500 0 0 1 2.500 15z']].map(([k, label, d]) => ({ label, d, run: () => this.making(k, s.nw.dir) })) : [],
      mkKey: e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); this.made(true); } if (e.key === 'Escape') { hush(e); this.made(false); } }, mkBlur: e => this.made(!!e.target.value.trim()),
      asideStyle: { width: s.w >= 1280 ? 256 : 216, flex: 'none', padding: '40px 16px 20px 0', display: 'flex', flexDirection: 'column', gap: 2, overflowY: 'auto', boxSizing: 'border-box' },
      onViz: e => this.vizInput(e), vizKey: e => this.vizKey(e), sync: e => { if (!e || !e.target.closest('textarea,button,.mm')) this.sync(); }, vizClick: e => this.vizClick(e),
      onPaste: e => { if (e.target.closest('textarea')) return; const d = e.clipboardData; if (d.files.length && [...d.files].some(f => /^image\//.test(f.type))) { e.preventDefault(); this.rng = getSelection().getRangeAt(0).cloneRange(); this.lnkCode = false; this.addImages(d.files); return; } const t = d.getData('text/plain').replace(/\r\n?/g, '\n'); if (!t) return; e.preventDefault(); const b = this.block(); if (!/\n/.test(t.trim()) || (b && b.closest('td,th,figcaption,pre'))) document.execCommand('insertText', false, b && b.closest('pre') ? t : t.replace(/\n/g, ' ')); else { document.execCommand('insertHTML', false, toHtml(t)); this.dress(); } this.readViz(true); },
      dragOver: e => { if ([...e.dataTransfer.types].includes('Files')) e.preventDefault(); },
      onDrop: e => { if (!e.dataTransfer.files.length) return; e.preventDefault(); this.lnkCode = false; this.rng = document.caretRangeFromPoint ? document.caretRangeFromPoint(e.clientX, e.clientY) : null; this.addImages(e.dataTransfer.files); },
      onCode: e => { this.last = 'code'; this.save(e.target.value); },
      codeKey: e => { const c = mod(e), K = e.key.toLowerCase(); if (c && (K === 'z' || K === 'y')) { e.preventDefault(); this.undo(K === 'z' && !e.shiftKey); } if (c && (K === 'b' || K === 'i')) { e.preventDefault(); this.fmtCode(K); } },
      codeClick: e => { if (!mod(e)) return; const t = e.target, v = t.value, p = t.selectionStart, a = v.lastIndexOf('\n', p - 1) + 1, z = v.indexOf('\n', p), l = v.slice(a, z < 0 ? v.length : z); for (const m of l.matchAll(LINK)) if (!m[1] && !m[3] && p - a >= m.index && p - a <= m.index + m[0].length) { this.follow(m[2] ? { w: m[2] } : { u: m[4] }); break; } },
      onScrollCode: () => this.scrolled('code'), onScrollViz: e => { const d = e.currentTarget.scrollTop > 6; if (d !== !!s.down) this.setState({ down: d }); this.scrolled('viz'); }, overCode: () => { this.over = 'code'; }, overViz: () => { this.over = 'viz'; }
    };
  }
}
