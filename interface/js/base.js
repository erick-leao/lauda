// Preact com o mínimo que as telas usam. As telas viram funções na montagem (ver ferramentas/montar.js).
const { Component: Tela, Fragment: $G, render } = preact;
const SEM_PX = /^(flex|flexGrow|flexShrink|opacity|order|zIndex|zoom|fontWeight|lineHeight|scale|fillOpacity|strokeOpacity|strokeWidth|strokeDashoffset|animationIterationCount|grid.*|tabSize)$/;
const $h = (t, p, ...k) => {
  const y = p && p.style;
  if (y && typeof y === 'object') {
    const o = {};
    for (const n in y) o[n] = typeof y[n] === 'number' && y[n] !== 0 && !SEM_PX.test(n) && !n.startsWith('--') ? y[n] + 'px' : y[n];
    p.style = o;
  }
  return preact.h(t, p, ...k);
};
const carrega = src => new Promise((ok, no) => {
  const s = document.createElement('script');
  s.src = src; s.onload = ok; s.onerror = () => no(new Error('não carregou ' + src));
  document.head.append(s);
});
const hush = e => { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); };
// No Mac os atalhos usam ⌘ e as setas do histórico são outras.
const MAC = /^Mac/.test(navigator.platform), mod = e => e.metaKey || !MAC && e.ctrlKey, TC = k => MAC ? '⌘' + k : 'Ctrl ' + k, REFAZ = MAC ? '⇧⌘Z' : 'Ctrl Y';
if (MAC) document.documentElement.classList.add('mac');
if (!Object.groupBy) Object.groupBy = (l, f) => { const o = Object.create(null); let i = 0; for (const x of l) (o[f(x, i++)] ||= []).push(x); return o; }; // WebKit antigo; o Mermaid usa
