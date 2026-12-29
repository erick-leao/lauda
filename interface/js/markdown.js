const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dec = s => { try { return decodeURIComponent(s); } catch (e) { return s; } };
const safe = u => /^(https?:|mailto:|#)/i.test(u) || !/^[^/?#]*:/.test(u) ? u : '#';
const nameOf = p => p.split('/').pop().replace(/\.(md|markdown)$/i, ''), dirOf = p => p.split('/').slice(0, -1).join('/'), titulo = p => /^index$/i.test(nameOf(p)) && dirOf(p) ? dirOf(p).split('/').pop() : nameOf(p);
const join = (d, p) => { const o = p[0] === '/' ? [] : d.split('/').filter(Boolean); for (const s of p.split('/')) { if (s === '..') o.pop(); else if (s && s !== '.') o.push(s); } return o.join('/'); };
const relTo = (d, p) => { const a = d.split('/').filter(Boolean), b = p.split('/'); while (a.length && b.length > 1 && a[0] === b[0]) { a.shift(); b.shift(); } return encodeURI('../'.repeat(a.length) + b.join('/')); };
const slug = s => s.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s+/g, '-');
const TAGS = /&lt;(mark|sub|sup|kbd|ins|u|b|strong|i|em|s|del|small)&gt;((?:(?!&lt;\1&gt;).)*?)&lt;\/\1&gt;/gi;
const noteRef = f => '<sup class="fnr" contenteditable="false" data-f="' + f + '">' + f + '</sup>';
function inl(s) {
  const keep = [], put = h => '\u0001' + (keep.push(h) - 1) + '\u0002';
  s = esc(s).replace(/`([^`]+)`/g, (_, c) => put('<code>' + c + '</code>'))
    .replace(/(?<![\p{L}\p{N}\\$])\$(?=[^\s$])([^$]*?[^\s$\\])\$(?![\p{L}\p{N}$])/gu, (_, c) => put('<span class="fx" contenteditable="false" data-src="' + c + '"></span>'))
    .replace(/&lt;br\s*\/?&gt;/gi, () => put('<br data-h="br">')).replace(/\[\^([^\]\s]+)\]/g, (_, f) => put(noteRef(f)))
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, t, u) => put('<img data-src="' + u + '" alt="' + t + '">'))
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, w, t) => put('<a data-w="' + w + '" href="' + encodeURI(w) + '.md">') + (t || w) + put('</a>'))
    .replace(/\[([^\]]+)\]\((&lt;.+?&gt;|[^)\s]+)\)/g, (_, t, u) => put('<a href="' + safe(u.startsWith('&lt;') ? encodeURI(u.slice(4, -4)) : u) + '">') + t + put('</a>'))
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/~~(.+?)~~/g, '<s>$1</s>').replace(/==(?=[^\s=])(.+?)==/g, '<mark data-m="1">$1</mark>');
  for (let k = 0, o; k < 4 && o !== s; k++) { o = s; s = s.replace(TAGS, (_, g, t) => '<' + g.toLowerCase() + ' data-h="' + g.toLowerCase() + '">' + t + '</' + g.toLowerCase() + '>'); }
  return s.replace(/\u0001(\d+)\u0002/g, (_, i) => keep[i]);
}
const HR = /^ {0,3}((-\s*){3,}|(\*\s*){3,}|(_\s*){3,})$/, PB = /^\s*(<div\s+style="\s*(page-)?break-after:\s*(always|page);?\s*"\s*>\s*<\/div>|<!--\s*(pagebreak|page-break|quebra de página)\s*-->|\\(newpage|pagebreak))\s*$/i, DEF = /^\[\^([^\]\s]+)\]:\s?(.*)$/, PBMD = '<div style="page-break-after: always"></div>';
const LI = /^(\s*)([-*+]|\d+\.)\s+(.*)$/, SEP = /^\|[\s:|-]*-[\s:|-]*$/, IMG = /^!\[([^\]]*)\]\(([^)\s]+)\)\s*$/;
const cells = l => l.trim().replace(/^\|/, '').replace(/([^\\]|^)\|$/, '$1').split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'));
const tools2 = a => '<div class="fb">' + (a ? '<button type="button" data-a="open">' + diz('Expandir e editar') + '</button>' : '') + '<button type="button" data-a="del">' + diz('Remover') + '</button></div>';
const CO = { NOTE: [diz('Nota'), 'i'], TIP: [diz('Dica'), '\u2713'], IMPORTANT: [diz('Importante'), '!'], WARNING: [diz('Atenção'), '!'], CAUTION: [diz('Cuidado'), '!'] };
const LG = { js: 'JavaScript', javascript: 'JavaScript', jsx: 'JSX', ts: 'TypeScript', typescript: 'TypeScript', py: 'Python', python: 'Python', sh: diz('Terminal'), bash: diz('Terminal'), html: 'HTML', css: 'CSS', json: 'JSON', yaml: 'YAML', yml: 'YAML', sql: 'SQL', java: 'Java', cs: 'C#', csharp: 'C#', go: 'Go', rust: 'Rust', php: 'PHP', xml: 'XML', md: 'Markdown', markdown: 'Markdown' };
const KW = /^(?:const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|class|extends|import|from|export|default|async|await|try|catch|finally|throw|typeof|instanceof|in|of|this|null|undefined|true|false|def|elif|lambda|pass|raise|with|as|is|not|and|or|None|True|False|self|public|private|protected|static|void|int|string|bool|boolean|float|double|struct|enum|interface|type|fn|mut|pub|use|match|impl|SELECT|FROM|WHERE|JOIN|ON|INSERT|INTO|VALUES|UPDATE|SET|DELETE|ORDER|GROUP|BY|LIMIT|AND|OR|NOT|echo|then|fi|done|sudo)$/;
const paint = (t, g) => !g || /^(text|txt|plain|md|markdown)$/i.test(g) ? esc(t) : t.replace(/(\/\/[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|(?:^|(?<=\s))#[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b\d[\w.]*)|([\p{L}_$][\p{L}\p{N}_$]*)(?=(\s*\()?)|[\s\S]/gmu, (m, c, s, n, w, f) => c && !(/^#/.test(c) && /^(css|js|ts|json|html|xml|svg)$/i.test(g)) ? '<span class="hc">' + esc(c) + '</span>' : s ? '<span class="hs">' + esc(s) + '</span>' : n ? '<span class="hn">' + n + '</span>' : w && KW.test(w) ? '<span class="hk">' + w + '</span>' : w && f ? '<span class="hf">' + w + '</span>' : esc(m));
const figMm = src => '<figure class="mm" contenteditable="false" data-src="' + esc(src) + '"><div class="dg"></div><span class="mk">' + esc(KD(kindOf(src)).name) + '</span>' + tools2(1) + '</figure>';
const figFx = (src, w) => '<figure class="fx" contenteditable="false" data-src="' + esc(src) + '"' + (w ? ' data-w="' + w + '"' : '') + '><div class="fo"></div><div class="fb"><button type="button" data-a="fx">' + diz('Editar') + '</button><button type="button" data-a="del">' + diz('Remover') + '</button></div></figure>';
const coHtml = (k, t) => '<blockquote data-c="' + k + '" data-t="' + CO[k][0] + '" data-i="' + CO[k][1] + '">' + t + '</blockquote>';
const figIm = (alt, u) => '<figure class="im" contenteditable="false" data-src="' + esc(u) + '"><img data-src="' + esc(u) + '" alt="' + esc(alt) + '"><figcaption contenteditable="true">' + esc(alt) + '</figcaption>' + tools2() + '</figure>';
const tableHtml = (r, c) => { const row = g => '<tr>' + ('<' + g + '><br></' + g + '>').repeat(c) + '</tr>'; return '<table><thead>' + row('th') + '</thead><tbody>' + row('td').repeat(r - 1) + '</tbody></table>'; };
const tableMd = (r, c) => { const row = '|' + '  |'.repeat(c); return [row, '|' + ' --- |'.repeat(c), ...Array(r - 1).fill(row)].join('\n'); };
function list(ls) {
  const base = ls[0].match(LI), ind = base[1].length, ol = /\d/.test(base[2]); let task = false, out = '', i = 0;
  while (i < ls.length) {
    let t = ls[i].match(LI)[3], sub = []; i++;
    while (i < ls.length && ls[i].match(LI)[1].length > ind) sub.push(ls[i++]);
    const k = t.match(/^\[([ xX])\]\s*(.*)$/); let box = '';
    if (k) { task = true; t = k[2]; box = '<input type="checkbox" contenteditable="false" aria-label="' + diz('Concluído') + '"' + (k[1] === ' ' ? '' : ' checked') + '>'; }
    out += '<li>' + box + (inl(t) || '<br>') + (sub.length ? list(sub) : '') + '</li>';
  }
  return ol ? '<ol>' + out + '</ol>' : '<ul' + (task ? ' class="tasks"' : '') + '>' + out + '</ul>';
}
function toHtml(md, notes) {
  const L = md.split('\n'), top = !notes; notes = notes || []; let o = '', i = 0, m;
  const special = l => !l.trim() || /^(#{1,6}\s|>|```|\||\$\$|<!--|<details[\s>])/i.test(l) || HR.test(l) || PB.test(l) || DEF.test(l) || LI.test(l) || IMG.test(l);
  if (top && L[0] === '---') { const e = L.indexOf('---', 1); if (e > 0 && L.slice(1, e).every(l => !l.trim() || /^(\s|-|#|[\w-]+\s*:)/.test(l))) { o = '<pre data-fm="1"><code>' + esc(L.slice(1, e).join('\n')) + '\n</code></pre>'; i = e + 1; } }
  while (i < L.length) {
    const l = L[i];
    if (!l.trim()) { i++; continue; }
    if (/^```/.test(l)) {
      const b = [], g = l.slice(3).trim(); i++; while (i < L.length && !/^```/.test(L[i])) b.push(L[i++]); i++;
      o += g === 'mermaid' ? figMm(b.join('\n')) : g === 'math' ? figFx(b.join('\n'), 'math') : '<pre' + (g ? ' data-lang="' + esc(g) + '" data-n="' + esc(LG[g.toLowerCase()] || g) + '"' : '') + '><code>' + paint(b.join('\n'), g) + '\n</code></pre>'; continue;
    }
    if (m = l.match(IMG)) { o += figIm(m[1], m[2]); i++; continue; }
    if (m = l.match(/^(#{1,6})\s+(.*)$/)) { o += '<h' + m[1].length + '>' + inl(m[2]) + '</h' + m[1].length + '>'; i++; continue; }
    if (PB.test(l)) { o += '<hr class="pb"' + (l.trim() === PBMD ? '' : ' data-src="' + esc(l.trim()) + '"') + '>'; i++; continue; }
    if (HR.test(l)) { o += '<hr' + (l === '---' ? '' : ' data-src="' + esc(l) + '"') + '>'; i++; continue; }
    if (m = l.match(/^\$\$(.+)\$\$\s*$/)) { o += figFx(m[1].trim(), 'one'); i++; continue; }
    if (/^\$\$/.test(l)) { let e = i + 1; while (e < L.length && !/\$\$\s*$/.test(L[e])) e++; if (e < L.length) { const b = [l.slice(2), ...L.slice(i + 1, e), L[e].replace(/\$\$\s*$/, '')]; o += figFx(b.join('\n').replace(/^\n|\n$/g, '')); i = e + 1; continue; } }
    if (/^<!--/.test(l)) { let e = i; while (e < L.length && !/-->/.test(L[e])) e++; if (e < L.length && /-->\s*$/.test(L[e])) { o += '<div class="cm">' + (L.slice(i, e + 1).join('\n').replace(/^<!--/, '').replace(/-->\s*$/, '').trim().split('\n').map(esc).join('<br>') || '<br>') + '</div>'; i = e + 1; continue; } }
    if (/^<details[\s>]/i.test(l)) {
      let e = i, d = 0; for (; e < L.length; e++) { d += (L[e].match(/<details[\s>]/gi) || []).length - (L[e].match(/<\/details>/gi) || []).length; if (d <= 0) break; }
      const x = L.slice(i, e + 1).join('\n').match(/^<details([^>]*)>\s*(?:<summary>([\s\S]*?)<\/summary>)?([\s\S]*)<\/details>\s*$/i);
      if (e < L.length && x) { const op = /\bopen\b/i.test(x[1]); o += '<details class="fold"' + (op ? ' open data-open="1"' : '') + '><summary>' + (inl((x[2] || '').trim().replace(/\s*\n\s*/g, ' ')) || '<br>') + '</summary><div class="fbody">' + toHtml(x[3].trim(), notes) + '</div></details>'; i = e + 1; continue; }
    }
    if (m = l.match(DEF)) { const b = [m[2]]; i++; while (i < L.length && /^(\t| {2,})\S/.test(L[i])) b.push(L[i++].trim()); notes.push('<p data-f="' + esc(m[1]) + '">' + (b.map(inl).join('<br>') || '<br>') + '</p>'); continue; }
    if (l[0] === '>') { const b = [], q = l.match(/^>\s*\[!(\w+)\]\s*$/), c = q && CO[q[1].toUpperCase()]; if (c) i++; while (i < L.length && L[i][0] === '>') b.push(inl(L[i++].replace(/^>\s?/, ''))); o += '<blockquote' + (c ? ' data-c="' + q[1].toUpperCase() + '" data-t="' + c[0] + '" data-i="' + c[1] + '"' : '') + '><p>' + (b.join('<br>') || '<br>') + '</p></blockquote>'; continue; }
    if (l[0] === '|' && SEP.test(L[i + 1] || '')) {
      const al = cells(L[i + 1]).map(c => /^:-*:$/.test(c) ? 'center' : /-:$/.test(c) ? 'right' : /^:-/.test(c) ? 'left' : ''), hd = cells(l);
      const row = (r, g) => '<tr>' + hd.map((_, k) => '<' + g + (al[k] ? ' align="' + al[k] + '"' : '') + '>' + (inl(r[k] || '') || '<br>') + '</' + g + '>').join('') + '</tr>';
      o += '<table><thead>' + row(hd, 'th') + '</thead><tbody>'; i += 2;
      while (i < L.length && L[i][0] === '|') o += row(cells(L[i++]), 'td');
      o += '</tbody></table>'; continue;
    }
    if (LI.test(l)) { const b = []; while (i < L.length && LI.test(L[i])) b.push(L[i++]); const n = b[0].match(LI)[1].length; o += list(b.map(x => x.match(LI)[1].length < n ? ' '.repeat(n) + x.trim() : x)); continue; }
    const b = [inl(l)]; i++; while (i < L.length && !special(L[i])) b.push(inl(L[i++]));
    o += '<p>' + b.join('<br>') + '</p>';
  }
  return (o || '<p><br></p>') + (top && notes.length ? '<section class="fns">' + notes.join('') + '</section>' : '');
}
function toMd(root) {
  const wrap = (t, k) => { const m = t.match(/^(\s*)([\s\S]*?)(\s*)$/); return m[2] ? m[1] + k + m[2] + k + m[3] : t; };
  const inline = n => [...n.childNodes].map(c => {
    if (c.nodeType === 3) return c.nodeValue.replace(/\u00a0/g, ' ').replace(/\n/g, ' ');
    const g = c.nodeName;
    if (g === 'BR') return c.dataset.h ? '<br>' : '\n'; if (/^(UL|OL|LI|INPUT|FIGURE|BUTTON|SECTION|DETAILS)$/.test(g)) return ''; if (/\bfx\b/.test(c.className)) return c.dataset.src ? '$' + c.dataset.src + '$' : ''; if (/\bfnr\b/.test(c.className)) return '[^' + c.dataset.f + ']';
    if (g === 'IMG') return c.dataset.src ? '![' + c.alt + '](' + c.dataset.src + ')' : '';
    if (g === 'CODE') return c.textContent ? '`' + c.textContent + '`' : '';
    const t = inline(c), H = c.dataset && c.dataset.h; if (!t) return '';
    if (H) return '<' + H + '>' + t + '</' + H + '>'; if (g === 'MARK' && c.dataset.m) return wrap(t, '=='); if (/^(MARK|SUB|SUP|KBD)$/.test(g)) return '<' + g.toLowerCase() + '>' + t + '</' + g.toLowerCase() + '>'; if (g === 'U' || g === 'INS') return '<ins>' + t + '</ins>';
    if (g === 'B' || g === 'STRONG') return wrap(t, '**'); if (g === 'I' || g === 'EM') return wrap(t, '*');
    if (g === 'S' || g === 'STRIKE' || g === 'DEL') return wrap(t, '~~');
    if (g === 'A') return !t ? '' : c.dataset.w ? '[[' + c.dataset.w + (t === c.dataset.w ? '' : '|' + t) + ']]' : '[' + t + '](' + c.getAttribute('href') + ')';
    return t;
  }).join('');
  const one = n => inline(n).trim(), cel = c => one(c).replace(/\n/g, ' ').replace(/\|/g, '\\|');
  // as listas de um item podem vir dentro de um <span> ou <div> que o navegador criou, e um <li> pode vir dentro de outro: nada disso pode sumir
  const dentro = li => [...li.querySelectorAll('ul,ol')].filter(l => l.parentElement.closest('ul,ol,li') === li), itens = n => [...n.children].flatMap(c => c.nodeName === 'LI' ? [c, ...itens(c).filter(x => x.nodeName === 'LI')] : /^[UO]L$/.test(c.nodeName) ? [c] : c.querySelector('li') ? itens(c) : n.nodeName !== 'LI' && c.textContent.trim() ? [c] : []);
  const lst = (n, d) => itens(n).map((li, i) => {
    if (li.nodeName === 'UL' || li.nodeName === 'OL') return lst(li, d + 1);
    const b = li.querySelector(':scope>input'), mk = n.nodeName === 'OL' ? (i + 1) + '. ' : '- ' + (n.className === 'tasks' ? (b && b.checked ? '[x] ' : '[ ] ') : '');
    return '  '.repeat(d) + mk + one(li).replace(/\n/g, ' ') + dentro(li).map(c => '\n' + lst(c, d + 1)).join('');
  }).join('\n');
  const blocks = root => { const out = []; (function walk(p) { let run = '';
    const flush = () => { if (run.trim()) out.push(run.trim()); run = ''; };
    for (const n of p.childNodes) {
      const g = n.nodeName;
      if (/^H[1-6]$/.test(g)) { flush(); out.push('#'.repeat(+g[1]) + ' ' + one(n).replace(/\n/g, ' ')); }
      else if (g === 'UL' || g === 'OL') { flush(); out.push(lst(n, 0)); }
      else if (g === 'SECTION') { flush(); const N = [...n.children].filter(c => c.dataset.f).map(c => '[^' + c.dataset.f + ']: ' + one(c).split('\n').join('\n    ')); if (N.length) out.push(N.join('\n')); }
      else if (g === 'DETAILS') { flush(); const S = n.querySelector(':scope>summary'), B = n.querySelector(':scope>.fbody'), b = B ? blocks(B).join('\n\n') : ''; out.push('<details' + (n.dataset.open ? ' open' : '') + '>\n<summary>' + (S ? one(S).replace(/\n/g, ' ') : '') + '</summary>\n\n' + (b ? b + '\n\n' : '') + '</details>'); }
      else if (n.className === 'cm') { flush(); const t = one(n).replace(/--+>?/g, '-'); if (t) out.push('<!-- ' + t + ' -->'); }
      else if (g === 'FIGURE' && /\bfx\b/.test(n.className)) { flush(); const w = n.dataset.w, t = n.dataset.src.trim(); if (t) out.push(w === 'math' ? '```math\n' + t + '\n```' : w === 'one' && !t.includes('\n') ? '$$' + t + '$$' : '$$\n' + t + '\n$$'); }
      else if (g === 'FIGURE') { flush(); const c = n.querySelector('figcaption'); out.push(n.className.startsWith('mm') ? '```mermaid\n' + n.dataset.src + '\n```' : '![' + (c ? c.textContent.replace(/[\[\]\n]/g, ' ').trim() : '') + '](' + n.dataset.src + ')'); }
      else if (g === 'BLOCKQUOTE') { flush(); const t = n.querySelector('ul,ol') ? blocks(n).join('\n\n') : [...n.children].some(c => /^(P|DIV)$/.test(c.nodeName)) ? [...n.childNodes].map(c => c.nodeType === 3 ? c.nodeValue : one(c)).join('\n') : one(n); out.push((n.dataset.c ? '> [!' + n.dataset.c + ']\n' : '') + t.trim().split('\n').map(x => '> ' + x).join('\n')); }
      else if (g === 'PRE') { flush(); const c = n.cloneNode(true), f = n.dataset.fm; c.querySelectorAll('br').forEach(b => b.replaceWith('\n')); const t = c.textContent.replace(/\n$/, ''); out.push(f ? '---\n' + t + '\n---' : '```' + (n.dataset.lang || '') + '\n' + t + '\n```'); }
      else if (g === 'HR') { flush(); out.push(n.dataset.src || (n.className === 'pb' ? PBMD : '---')); }
      else if (g === 'TABLE') { flush(); const r = [...n.rows].map(x => '| ' + [...x.cells].map(cel).join(' | ') + ' |'); r.splice(1, 0, '| ' + [...n.rows[0].cells].map(c => ({ center: ':---:', right: '---:', left: ':---' })[c.getAttribute('align')] || '---').join(' | ') + ' |'); out.push(r.join('\n')); }
      else if (g === 'P' && !n.querySelector('ul,ol,table,pre,figure,blockquote,h1,h2,h3,hr,details')) { flush(); const t = one(n); if (t) out.push(t); }
      else if (g === 'DIV' || g === 'P') { flush(); walk(n); }
      else if (n.nodeType === 1 && n.querySelector('ul,ol,table,pre,figure,blockquote,h1,h2,h3,h4,h5,h6,p,hr,details')) { flush(); walk(n); }
      else { const w = document.createElement('i'); w.append(n.cloneNode(true)); run += inline(w); }
    }
    flush(); })(root); return out; };
  return blocks(root).join('\n\n') + '\n';
}
function paintCode(md) {
  let fence = false;
  return md.split('\n').map(l => {
    let h = esc(l);
    if (/^```/.test(l)) { fence = !fence; h = '<i>' + h + '</i>'; }
    else if (fence) h = '<u>' + h + '</u>';
    else if (/^#{1,6}\s/.test(l)) h = h.replace(/^(#+)(.*)$/, '<i>$1</i><b>$2</b>');
    else if (SEP.test(l) || HR.test(l) || /^\$\$\s*$/.test(l)) h = '<i>' + h + '</i>';
    else {
      h = h.replace(/(&lt;(?:!--.*?--|\/?[a-z](?:(?!&gt;).)*?)&gt;|\[\^[^\]]+\]:?|(?<![\p{L}\p{N}$])\${1,2}(?=\S)[^$]+\${1,2}(?![\p{L}\p{N}$]))|(\[\[[^\]]+\]\])|(\[[^\]]*\])(\([^)]+\))|(`[^`]+`)|(\*\*.+?\*\*)|(~~.+?~~)/gu, (a, x, w, t, u, c, b) => x ? '<i>' + a + '</i>' : w || c ? '<u>' + a + '</u>' : t ? '<u>' + t + '</u><i>' + u + '</i>' : b ? '<b>' + b + '</b>' : '<i>' + a + '</i>');
      h = h.replace(/^(\s*(?:[-*+]|\d+\.)\s(?:\[[ xX]\])?|&gt;)/, '<i>$1</i>');
      if (l[0] === '|') h = h.replace(/\|/g, '<i>|</i>');
    }
    return '<div class="ln">' + h + '</div>';
  }).join('');
}
const plain = s => s.replace(/<!--[\s\S]*?-->|<\/?[a-z][^>\n]*>|\[\^[^\]\s]+\]:?/gi, '').replace(/!?\[\[?([^\]|]+)(?:\|([^\]]+))?\]\]?(\([^)]+\))?/g, (_, a, b) => b || a).replace(/[*`~]/g, '');
function headings(md) { let f = false; const r = []; md.split('\n').forEach((l, i) => { if (/^```/.test(l)) f = !f; const m = !f && l.match(/^(#{1,3})\s+(.+)$/); if (m) r.push({ lv: m[1].length, text: plain(m[2]), line: i }); }); return r; }
const LINK = /(!?)\[\[([^\]|]+)(?:\|[^\]]+)?\]\]|(!?)\[[^\]]*\]\(([^)\s]+)\)/g;
const linksIn = md => [...md.replace(/```[\s\S]*?(```|$)/g, '').replace(/`[^`\n]+`/g, '').matchAll(LINK)].filter(m => !m[1] && !m[3]).map(m => m[2] ? { w: m[2] } : { u: m[4] }).filter(l => l.w || !/^[a-z]+:/i.test(l.u));
