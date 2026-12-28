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
