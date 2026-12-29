// Monta a interface em dist/: junta os estilos e os scripts e transforma as telas (.html) em funções do Preact.
//
// Nas telas:
//   {{a.b}}                         valor calculado em renderVals()
//   <se teste="{{ x }}">            só aparece quando x vale
//   <cada lista="{{ xs }}" item="x"> repete para cada item
// O texto fixo das telas passa por diz(), que procura a tradução em interface/idiomas (ver interface/js/base.js).
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..'), UI = path.join(RAIZ, 'interface'), DIST = path.join(RAIZ, 'dist'), NM = path.join(RAIZ, 'node_modules');
const le = (...p) => fs.readFileSync(path.join(...p), 'utf8');

const VAZIAS = new Set(['input', 'img', 'br', 'hr']), ENT = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: '\u00a0' };
const ent = s => s.replace(/&(amp|lt|gt|quot|nbsp|#\d+);/g, (m, k) => ENT[k] || String.fromCodePoint(+k.slice(1)));
const camelo = s => s.replace(/-(\w)/g, (m, c) => c.toUpperCase());

function arvore(t) {
  const raiz = { k: [] }, pilha = [raiz];
  let i = 0;
  while (i < t.length) {
    const topo = pilha[pilha.length - 1];
    if (t.startsWith('</', i)) {
      const j = t.indexOf('>', i), n = t.slice(i + 2, j).trim();
      if (topo.n !== n) throw new Error(`</${n}> fecha <${topo.n}>, perto de: ${t.slice(Math.max(0, i - 80), i + 20)}`);
      pilha.pop(); i = j + 1;
    } else if (t[i] === '<' && /[a-zA-Z]/.test(t[i + 1])) {
      const m = /^<([a-zA-Z][\w-]*)/.exec(t.slice(i, i + 60)), e = { n: m[1], a: [], k: [] };
      let fecha = false; i += m[0].length;
      for (;;) {
        while (/\s/.test(t[i])) i++;
        if (t[i] === '>') { i++; break; }
        if (t.startsWith('/>', i)) { i += 2; fecha = true; break; }
        const q = /^([^\s=>/]+)(?:\s*=\s*"([^"]*)")?/.exec(t.slice(i)); e.a.push([q[1], q[2]]); i += q[0].length;
      }
      topo.k.push(e); if (!fecha && !VAZIAS.has(e.n)) pilha.push(e);
    } else { let j = t.indexOf('<', i + 1); if (j < 0) j = t.length; topo.k.push(t.slice(i, j)); i = j; }
  }
  if (pilha.length > 1) throw new Error(`<${pilha.pop().n}> não foi fechada`);
  return raiz;
}
const nome = (p, loc) => { p = p.trim(); if (/^(true|false|null)$/.test(p)) return p; const [a, ...r] = p.split('.'); return (loc.includes(a) ? a : '$.' + a) + r.map(x => '?.' + x).join(''); };
const partes = (v, loc) => v.split(/(\{\{[^}]*\}\})/).filter(Boolean).map(x => x.startsWith('{{') ? nome(x.slice(2, -2), loc) : JSON.stringify(ent(x)));
// texto que a pessoa lê: vira diz("Novo em {0}", $.root)
const MARCAS = new Set(['Lauda', 'Aa', 'Ag']), LIDOS = new Set(['aria-label', 'title', 'placeholder', 'alt']), usados = [];
const texto = (v, loc) => {
  const P = v.split(/(\{\{[^}]*\}\})/).filter(Boolean), args = []; let k = ''; P.forEach(x => { if (x.startsWith('{{')) { k += '{' + args.length + '}'; args.push(nome(x.slice(2, -2), loc)); } else k += ent(x); });
  if (!/\p{L}{2}/u.test(k) || MARCAS.has(k.trim())) return null;
  usados.push(k); return `diz(${[JSON.stringify(k), ...args]})`;
};
const valor = (v, loc) => { const so = /^\s*\{\{([^}]*)\}\}\s*$/.exec(v); return so ? nome(so[1], loc) : v.includes('{{') ? `[${partes(v, loc)}].join("")` : JSON.stringify(ent(v)); };
const filhos = (k, loc) => k.map(x => gera(x, loc)).filter(Boolean).join(',');
function gera(e, loc) {
  if (typeof e === 'string') { const t = e.replace(/\s*\n\s*/g, ''); return t ? texto(t, loc) || partes(t, loc).join(',') : ''; }
  const A = Object.fromEntries(e.a);
  if (e.n === 'se') return `(${valor(A.teste, loc)})?$h($G,null,${filhos(e.k, loc)}):null`;
  if (e.n === 'cada') return `(${valor(A.lista, loc)}||[]).map(${A.item}=>$h($G,null,${filhos(e.k, [...loc, A.item])}))`;
  const comp = /^[A-Z]/.test(e.n);
  const props = e.a.map(([n, v]) => {
    if (v === undefined) return JSON.stringify(n) + ':true';
    if (comp) return camelo(n) + ':' + valor(v, loc);
    if (/^(spellcheck|contenteditable)$/i.test(n)) return `${n.toLowerCase()}:String(${valor(v, loc)})`;
    return JSON.stringify(n === 'onDoubleClick' ? 'onDblClick' : n) + ':' + (LIDOS.has(n) && texto(v, loc) || valor(v, loc));
  });
  return `$h(${comp ? e.n : JSON.stringify(e.n)},{${props}}${e.k.length ? ',' + filhos(e.k, loc) : ''})`;
}
const tela = (n, scripts, extra = '') => `const ${n}=(()=>{\n${scripts.map(f => le(UI, 'js', f + '.js')).join('\n')}\nComponent.prototype.render=function(){const $=this.renderVals();return $h($G,null,${filhos(arvore(le(UI, 'telas', n.toLowerCase() + '.html')).k, [])})};\n${extra}return Component})();\n`;

// ---- fontes
const LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const FONTES = [
  ['Newsreader', '@fontsource-variable/newsreader', 'newsreader-latin-standard-normal', 'normal', '200 800', LATIN], ['Newsreader', '@fontsource-variable/newsreader', 'newsreader-latin-standard-italic', 'italic', '200 800', LATIN],
  ['Inter', '@fontsource-variable/inter', 'inter-latin-standard-normal', 'normal', '100 900', LATIN], ['Inter', '@fontsource-variable/inter', 'inter-latin-standard-italic', 'italic', '100 900', LATIN],
  ['JetBrains Mono', '@fontsource-variable/jetbrains-mono', 'jetbrains-mono-latin-wght-normal', 'normal', '100 800', LATIN], ['JetBrains Mono', '@fontsource-variable/jetbrains-mono', 'jetbrains-mono-latin-wght-italic', 'italic', '100 800', LATIN],
  ['STIX Two Math', '@fontsource/stix-two-math', 'stix-two-math-math-400-normal', 'normal', '400'],
];
fs.rmSync(DIST, { recursive: true, force: true }); fs.mkdirSync(path.join(DIST, 'fontes'), { recursive: true });
const face = FONTES.map(([f, pac, arq, estilo, peso, uni]) => { fs.copyFileSync(path.join(NM, pac, 'files', arq + '.woff2'), path.join(DIST, 'fontes', arq + '.woff2')); return `@font-face{font-family:'${f}';font-style:${estilo};font-weight:${peso};font-display:block;src:url(fontes/${arq}.woff2) format('woff2')${uni ? ';unicode-range:' + uni : ''}}`; });

// ---- idiomas e caderno de exemplo
const pasta = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? pasta(path.join(d, e.name)) : [path.join(d, e.name)]);
const IDIOMAS = Object.fromEntries(fs.readdirSync(path.join(UI, 'idiomas')).sort().map(f => [f.replace('.json', ''), JSON.parse(le(UI, 'idiomas', f))]));
const EXEMPLO = Object.fromEntries(fs.readdirSync(path.join(UI, 'exemplo')).map(l => { const d = path.join(UI, 'exemplo', l); return [l, pasta(d).map(f => ({ p: path.relative(d, f).split(path.sep).join('/').normalize('NFC'), m: le(f).replace(/\r\n/g, '\n') })).sort((a, b) => a.p.localeCompare(b.p, 'pt-BR', { numeric: true }))]; }));

// ---- saída
const pre = le(NM, 'preact/dist/preact.mjs').replace(/\/\/# source.*$/m, '').replace(/export\s*\{([^}]*)\};?/, (m, x) => 'return {' + x.split(',').map(y => { const [a, b] = y.trim().split(/\s+as\s+/); return (b || a) + ':' + a; }) + '};');
const js = [`const preact=(()=>{${pre}})();`, `const IDIOMAS=${JSON.stringify(IDIOMAS)},EXEMPLO=${JSON.stringify(EXEMPLO)};`, le(UI, 'js/base.js'), tela('Diagrama', ['mermaid-texto', 'mermaid-desenho', 'diagrama']), tela('Principal', ['mermaid-texto', 'mermaid-desenho', 'markdown', 'juntar', 'principal'], 'Component.util={dirOf,nameOf,titulo,toHtml,toMd,DOCS};'), le(UI, 'js/app.js'), "render($h(App,Object.fromEntries(new URLSearchParams(location.search))),document.getElementById('raiz'));"].join('\n');
new Function(js); // confere a sintaxe antes de gravar
fs.writeFileSync(path.join(DIST, 'app.js'), js);
fs.writeFileSync(path.join(DIST, 'app.css'), [...face, ...['base', 'documento', 'desenho', 'codigo', 'editor', 'app'].map(f => le(UI, 'estilos', f + '.css'))].join('\n'));
fs.writeFileSync(path.join(DIST, 'index.html'), '<!doctype html>\n<html><head><meta charset="utf-8"><title>Lauda</title><link rel="stylesheet" href="app.css"></head><body><div id="raiz"></div><script src="app.js"></script></body></html>\n');
fs.copyFileSync(path.join(NM, 'mermaid/dist/mermaid.min.js'), path.join(DIST, 'mermaid.min.js'));
fs.copyFileSync(path.join(NM, 'katex/dist/katex.min.js'), path.join(DIST, 'katex.min.js'));
fs.copyFileSync(path.join(UI, 'exemplo.svg'), path.join(DIST, 'exemplo.svg'));
if (require.main !== module) module.exports = { usados: new Set(usados), IDIOMAS };
else console.log('dist/ pronta: ' + (js.length / 1024 | 0) + ' kB de interface');
