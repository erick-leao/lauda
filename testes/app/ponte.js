// A ponte entre os testes e o app aberto. Os testes falam com __app e __dg; aqui esses nomes chegam aos stores
// e às partes dos editores pela árvore do Vue que está na página. O app não leva nada feito só para teste.
const fs = require('fs'), path = require('path');
const DIC = JSON.parse(fs.readFileSync(path.join(__dirname, '../../src/config/i18n/en.json'), 'utf8'));

function cria(DIC) {
  const vue = document.getElementById('raiz')?.__vue_app__; if (!vue || window.__app) return !!window.__app;
  const loja = n => vue.config.globalProperties.$pinia._s.get(n), raiz = document.getElementById('raiz');
  // o que um componente entrega aos de dentro com provide()
  const entregue = nome => {
    const olha = v => {
      if (!v || typeof v !== 'object') return;
      if (Array.isArray(v)) { for (const x of v) { const r = olha(x); if (r) return r; } return; }
      if (v.component) { const p = v.component.provides, s = Object.getOwnPropertySymbols(p).find(s => s.description === nome); return s ? p[s] : olha(v.component.subTree); }
      return olha(v.children);
    };
    return olha(raiz._vnode);
  };
  const app = loja('app'), docs = loja('documents'), editor = loja('editor'), pasta = loja('folder'), texto = () => entregue('editor'), dg = () => entregue('diagram-editor');
  const MODO = { visual: 'visual', codigo: 'code', dividido: 'split' }, SALVO = { ok: 'saved', indo: 'saving', erro: 'error' }, ao = (o, v) => Object.keys(o).find(k => o[k] === v);
  const FMT = { b: 'bold', i: 'italic', s: 'strike', q: 'quote', ul: 'bullets', ol: 'numbers', task: 'tasks' };
  const POP = { look: 'look', table: 'table', image: 'image', mm: 'diagram', more: 'more', fx: 'formula', lang: 'language', novo: 'new-item' };
  const muda = {
    home: v => { app.isHomeOpen = v; }, theme: v => { app.theme = v; }, side: v => { app.sidebarChoice = v; }, out: v => { loja('outline').choice = v; }, mode: v => { editor.mode = MODO[v]; }, pop: v => { app.popover = v ? POP[v] : null; },
    // a pergunta de verdade: a que aparece ao clicar num link sem destino
    ask: v => { if (!v) { app.question = null; return; } const a = document.createElement('a'); a.setAttribute('href', v); texto().surface.visual.value.querySelector('p').append(a); a.click(); a.remove(); }, note: v => { app.notice = v; }, sv: v => { pasta.saveState = SALVO[v]; }, finding: v => { app.isSearchOpen = v; }, laudinho: v => { Object.assign(loja('mascot').settings, v); },
    q: v => { const i = document.querySelector('[role=dialog] input'); if (i) { i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); } },
  };
  window.IDIOMA = document.documentElement.lang.slice(0, 2); window.DIC = window.IDIOMA === 'en' ? DIC : {};
  window.__app = {
    get state() { return { home: app.isHomeOpen, erro: app.homeError, note: app.notice, docs: docs.documents.map(d => ({ p: d.path, m: d.content })), cur: docs.documents.findIndex(d => d.path === docs.path), sv: ao(SALVO, pasta.saveState), dirs: [...docs.emptyFolders], root: docs.folderName, finding: app.isSearchOpen }; },
    get raiz() { return pasta.root; }, path: () => docs.path, md: () => docs.content, mode: () => ao(MODO, editor.mode),
    get viz() { return texto()?.surface.visual.value; }, get ta() { return texto()?.surface.source.value; }, get vb() { return texto()?.surface.visualScroller.value; }, get cb() { return texto()?.surface.sourceScroller.value; },
    open: i => docs.open(docs.documents[i].path), abrir: p => pasta.open(p), reler: () => pasta.refresh(), create: p => pasta.createDocument(p, { focusEnd: true }), making: (tipo, dentro) => docs.startCreating(tipo === 'dir' ? 'folder' : 'document', dentro),
    put: (i, m) => pasta.edit(docs.documents[i].path, m), addImages: f => texto().images.addFiles(f), sync: () => texto().tracker.sync(), pdf: destino => { loja('pdf').save({ path: docs.path, title: docs.title, content: docs.content }, destino); }, pedePdf: f => { loja('pdf').exportDocument = f; }, fmtViz: k => texto().toolbar.run(FMT[k] ?? k),
    setState: s => Object.entries(s).forEach(([k, v]) => muda[k](v)),
    renderVals: () => ({ goHome: app.goHome, title: docs.title, crumb: docs.folder }),
    rows: () => docs.rows.map(r => r.type === 'input' ? { row: false } : { row: true, lv: r.depth, name: r.name, chev: r.isCollapsible, on: r.isCurrent }),
    openDg: i => editor.openDiagram(i, { canEdit: true }), verDg: i => editor.openDiagram(i), closeDg: () => { app.openDiagram = null; },
  };
  // o editor de diagramas
  const PAINEL = { move: 'animation', rel: 'relation', msg: 'message', ca: 'from-count', cb: 'to-count', ecolor: 'edge-color', in: 'inside', gdir: 'direction' };
  const mexe = {
    sel: (v, { state }) => { state.selection.value = !v ? null : v.t === 'n' ? { type: 'node', id: v.id } : v.t === 'e' ? { type: 'edge', index: v.i } : { type: 'many', ids: v.ids }; },
    pick: (v, { state, pointer, creation, viewport }) => { if (v?.k === 'new') creation.choose({ from: state.selectedIds.value[0] ?? [...dg().drawing.diagram.value.nodes.keys()][0], side: 'right' }, { x: 300, y: 300 }, null); else state.panel.value = v ? { type: PAINEL[v.k] ?? v.k } : null; },
    gal: (v, { state }) => { state.menu.value = v ? 'gallery' : null; }, modeOpen: (v, { state }) => { state.menu.value = v ? 'positions' : null; }, kindOpen: (v, { state }) => { state.menu.value = v ? 'kinds' : null; },
    warn: (v, { notices }) => { notices.hasMovedByHand.value = v; }, code: (v, { state }) => { state.isCodeOpen.value = v; },
  };
  Object.defineProperty(window, '__dg', {
    get() {
      const e = dg(); if (!e) return undefined; const { drawing, history } = e;
      return {
        setState: s => Object.entries(s).forEach(([k, v]) => mexe[k](v, e)), set: (src, o = {}) => { e.changes.replace(src, { fits: true, ...('sel' in o ? { selection: o.sel } : {}) }); },
        get state() { return { err: drawing.error.value }; }, get kind() { return history.kind.value.id; }, get src() { return history.source.value; },
        objetos: () => [...drawing.map.value.nodes].map(([id, e]) => [id, e.querySelector('rect,circle,polygon,path') ?? e]), get M() { const d = drawing.diagram.value; return d && { nodes: d.nodes }; }, opts: () => e.creation.options().map(o => [o.id]), make: (_, shape) => { e.creation.create({ shape }); }, addGroup: () => { e.creation.createGroup(); },
      };
    },
  });
  return true;
}

/** espera a página ficar pronta e põe a ponte nela; "nova" é uma página carregada depois da marcada com __velha */
module.exports = async (ex, { nova = false } = {}) => {
  for (let i = 0; i < 60; i++) {
    const pronta = await ex(nova => !(nova && window.__velha) && !!document.getElementById('raiz')?.firstElementChild, nova).catch(() => false);
    if (pronta && await ex(cria, DIC).catch(() => false)) return true;
    await new Promise(r => setTimeout(r, 200));
  }
  return false;
};
