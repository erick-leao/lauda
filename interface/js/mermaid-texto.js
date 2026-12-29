/* ---- Mermaid: biblioteca, tipos, leitura e escrita ---- */
let MM;
function mermaidLib() {
  if (window.mermaid) return Promise.resolve(window.mermaid);
  return MM || (MM = carrega('mermaid.min.js').then(() => { if (!window.mermaid) throw new Error('lib'); return window.mermaid; }).catch(e => { MM = null; throw e; }));
}
const DAY = (() => { const d = new Date(), z = x => String(x).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); })();
const KINDS = [
  { id: 'flow', name: diz('Fluxograma'), sub: diz('Passos e decisões'), re: /^(flowchart|graph)\b/, vis: 1, free: 1, d: 'M3 3h6v4H3zM15 3h6v4h-6zM9 17h6v4H9zM6 7v5h12V7M12 12v5', tpl: diz('flowchart LR\n  A([Início]) --> B{Decisão}\n  B -->|Sim| C[Fazer]\n  B -->|Não| D[Revisar]\n  C --> E([Fim])\n  D --> E') },
  { id: 'seq', name: diz('Sequência'), sub: diz('Mensagens entre partes'), re: /^sequenceDiagram\b/, vis: 1, d: 'M3 3h6v4H3zM15 3h6v4h-6zM6 7v14M18 7v14M6 12h11M15 10l2.500 2-2.500 2', tpl: diz('sequenceDiagram\n  participant A as Cliente\n  participant B as Sistema\n  A->>B: Faz o pedido\n  B-->>A: Confirma') },
  { id: 'state', name: diz('Estados'), sub: diz('Situações e mudanças'), re: /^stateDiagram(-v2)?\b/, vis: 1, free: 1, d: 'M5 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM5 12h4M9 8h8v8H9zM17 12h3M23.500 12a1.800 1.800 0 1 1-3.600 0 1.800 1.800 0 0 1 3.600 0z', tpl: diz('stateDiagram-v2\n  direction LR\n  [*] --> Rascunho\n  Rascunho --> Publicado : aprovar\n  Publicado --> Rascunho : revisar\n  Publicado --> [*]') },
  { id: 'class', name: diz('Classes'), sub: diz('Estrutura de um sistema'), re: /^classDiagram(-v2)?\b/, vis: 1, free: 1, d: 'M3 4h18v16H3zM3 9h18M3 14h18', tpl: diz('classDiagram\n  class Documento {\n    +titulo\n    +salvar()\n  }\n  class Nota {\n    +texto\n  }\n  Documento <|-- Nota') },
  { id: 'er', name: diz('Entidades'), sub: diz('Tabelas e relações'), re: /^erDiagram\b/, vis: 1, free: 1, d: 'M3 5h7v7H3zM14 12h7v7h-7zM3 8h7M14 15h7M10 8.500h7.500V12', tpl: diz('erDiagram\n  CLIENTE {\n    int id PK\n    string nome\n  }\n  PEDIDO {\n    int id PK\n    date data\n  }\n  CLIENTE ||--o{ PEDIDO : faz') },
  { id: 'mind', name: diz('Mapa mental'), sub: diz('Ideias que se ramificam'), re: /^mindmap\b/, vis: 1, d: 'M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM9.500 10L5 6M9.500 14L5 18M14.500 10L19 6M14.500 14L19 18', tpl: diz('mindmap\n  root((Ideia central))\n    Primeira\n      Detalhe\n    Segunda\n    Terceira') },
  { id: 'gantt', name: diz('Cronograma'), sub: diz('Tarefas no tempo'), re: /^gantt\b/, d: 'M3 5h9M7 10h9M11 15h9M3 20h18', add: [[diz('Tarefa'), diz('  Nova tarefa :3d')], [diz('Seção'), diz('  section Nova seção')]], tpl: diz('gantt\n  dateFormat YYYY-MM-DD\n  axisFormat %d/%m\n  section Preparar\n  Pesquisa :a, {0}, 4d\n  Desenho :b, after a, 5d\n  section Fazer\n  Construção :c, after b, 8d', DAY) },
  { id: 'pie', name: diz('Pizza'), sub: diz('Partes de um todo'), re: /^pie\b/, d: 'M12 3a9 9 0 1 0 9 9h-9zM15 3.500A9 9 0 0 1 20.500 9H15z', add: [[diz('Fatia'), diz('  "Nova fatia" : 10')]], tpl: diz('pie showData\n  "Leitura" : 45\n  "Escrita" : 35\n  "Revisão" : 20') },
  { id: 'time', name: diz('Linha do tempo'), sub: diz('Fatos em ordem'), re: /^timeline\b/, d: 'M2 12h20M6 12V7M12 12v5M18 12V7M6 5.500h.01M12 18.500h.01M18 5.500h.01', add: [[diz('Período'), diz('  Novo período : Evento')]], tpl: diz('timeline\n  Janeiro : Ideia\n  Fevereiro : Desenho : Protótipo\n  Março : Lançamento') }];
const KD = id => KINDS.find(k => k.id === id) || { id: 'other', name: diz('Outro tipo'), sub: '', d: 'M4 4h16v16H4z' };
const headAt = L => { let i = 0; if ((L[0] || '').trim() === '---') { i = L.findIndex((l, k) => k && l.trim() === '---') + 1; } while (i < L.length && (!L[i].trim() || /^\s*%%/.test(L[i]))) i++; return i; };
const kindOf = src => { const L = src.split('\n'), h = (L[headAt(L)] || '').trim(), k = KINDS.find(k => k.re.test(h)); return k ? k.id : 'other'; };
const SH = { rect: ['[', ']'], round: ['(', ')'], stadium: ['([', '])'], diamond: ['{', '}'], cyl: ['[(', ')]'], circle: ['((', '))'], hex: ['{{', '}}'], para: ['[/', '/]'], sub: ['[[', ']]'], flag: ['>', ']'], trap: ['[/', '\\]'], para2: ['[\\', '\\]'], trap2: ['[\\', '/]'], dbl: ['(((', ')))'] };
const SHO = ['dbl', 'circle', 'stadium', 'cyl', 'sub', 'hex', 'para', 'trap', 'para2', 'trap2', 'flag', 'round', 'diamond', 'rect'];
// chave: [nome, desenho 24x20, nome no Mermaid, versão mínima]
const FORMS = {
  rect: [diz('Processo'), 'M2 4h20v12H2z', 'rect'], round: [diz('Etapa'), 'M6 4h12a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z', 'rounded'], stadium: [diz('Início ou fim'), 'M8 4h8a6 6 0 0 1 0 12H8A6 6 0 0 1 8 4z', 'stadium'], diamond: [diz('Decisão'), 'M12 1.500L22 10l-10 8.500L2 10z', 'diam'], circle: [diz('Conexão'), 'M20 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0z', 'circle'], dbl: [diz('Parada§forma'), 'M20 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM17.300 10a5.300 5.300 0 1 1-10.600 0 5.300 5.300 0 0 1 10.600 0z', 'dbl-circ'], hex: [diz('Preparação'), 'M6 4h12l4 6-4 6H6l-4-6z', 'hex'], flag: [diz('Observação'), 'M2 4h20v12H2l5-6z', 'odd'], text: [diz('Só texto'), 'M6 5V3.500h12V5M12 3.500v13M9.500 16.500h5', 'text'],
  sub: [diz('Subprocesso'), 'M2 4h20v12H2zM5.500 4v12M18.500 4v12', 'fr-rect'], para: [diz('Entrada ou saída'), 'M6.500 4H22l-4.500 12H2z', 'lean-r'], para2: [diz('Saída ou entrada'), 'M2 4h15.500L22 16H6.500z', 'lean-l'], trap: [diz('Ação prioritária'), 'M6.500 4h11L22 16H2z', 'trap-b'], trap2: [diz('Operação manual'), 'M2 4h20l-4.500 12h-11z', 'trap-t'], 'sl-rect': [diz('Entrada manual'), 'M2 8.500L22 4v12H2z', 'sl-rect'], 'lin-rect': [diz('Processo com linha'), 'M2 4h20v12H2zM5.500 4v12', 'lin-rect'], 'div-rect': [diz('Processo dividido'), 'M2 4h20v12H2zM2 7.500h20', 'div-rect'], 'tag-rect': [diz('Processo marcado'), 'M2 4h20v12H2zM16.500 16l5.500-5.500', 'tag-rect'], 'st-rect': [diz('Vários processos'), 'M2 7.500h15.500v9H2zM4.500 7.500V5H20v9h-2.500M7 5V2.500h15.500v9H20', 'st-rect'], 'notch-rect': [diz('Cartão'), 'M6 4h16v12H2V8z', 'notch-rect'], 'notch-pent': [diz('Limite de repetição'), 'M6 4h12l4 4v8H2V8z', 'notch-pent'], delay: [diz('Espera'), 'M3 4h11a6 6 0 0 1 0 12H3z', 'delay'], 'curv-trap': [diz('Tela'), 'M6.500 4H16a6 6 0 0 1 0 12H6.500L2 10z', 'curv-trap'],
  cyl: [diz('Banco de dados'), 'M5 5c0-3.300 14-3.300 14 0v10c0 3.300-14 3.300-14 0zM5 5c0 3.300 14 3.300 14 0', 'cyl'], 'lin-cyl': [diz('Disco'), 'M5 5c0-3.300 14-3.300 14 0v10c0 3.300-14 3.300-14 0zM5 5c0 3.300 14 3.300 14 0M5 8.500c0 3.300 14 3.300 14 0', 'lin-cyl'], 'h-cyl': [diz('Acesso direto'), 'M5.500 4h13c3.300 0 3.300 12 0 12h-13c-3.300 0-3.300-12 0-12zM18.500 4c-3.300 0-3.300 12 0 12', 'h-cyl'], 'bow-rect': [diz('Dados guardados'), 'M6 4h16c-3 3-3 9 0 12H6C1.500 13 1.500 7 6 4z', 'bow-rect'], 'win-pane': [diz('Memória interna'), 'M2 4h20v12H2zM2 7.500h20M5.500 4v12', 'win-pane'], datastore: [diz('Depósito de dados'), 'M2 4.500h20M2 15.500h20M6 10h12', 'datastore', '11.17'], bucket: [diz('Armazenamento'), 'M4 5c0-2.500 16-2.500 16 0l-2.500 11c-.8 2-10.200 2-11 0zM4 5c0 2.500 16 2.500 16 0', 'bucket', '11.17'],
  doc: [diz('Documento'), 'M2 4h20v11c-4-2-7-2-10 0s-7 2-10 0z', 'doc'], docs: [diz('Vários documentos'), 'M2 7.500h15.500v8.500c-3-1.700-5.200-1.500-7.700 0s-5.300 1.500-7.800 0zM4.500 7.500V5H20v8.500l-2.500-.6M7 5V2.500h15.500V11L20 10.400', 'docs'], 'lin-doc': [diz('Documento com linha'), 'M2 4h20v11c-4-2-7-2-10 0s-7 2-10 0zM5.500 4v11.700', 'lin-doc'], 'tag-doc': [diz('Documento marcado'), 'M2 4h20v11c-4-2-7-2-10 0s-7 2-10 0zM16.500 13.600L22 9.500', 'tag-doc'], tape: [diz('Fita de papel'), 'M2 5c4 2 7 2 10 0s7-2 10 0v10c-3-2-7-2-10 0s-6 2-10 0z', 'flag'], folder: [diz('Pasta'), 'M2 16V5.500A1.500 1.500 0 0 1 3.500 4h5L10.500 6.500H22V16z', 'folder', '11.17'],
  'sm-circ': [diz('Ponto de início'), 'M15.500 10a3.500 3.500 0 1 1-7 0 3.500 3.500 0 0 1 7 0z', 'sm-circ'], 'fr-circ': [diz('Ponto de fim'), 'M18 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0zM14.500 10a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z', 'fr-circ'], 'f-circ': [diz('Junção'), 'M14 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM12 9.500v1', 'f-circ'], 'cross-circ': [diz('Resumo'), 'M20 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM6.300 4.300l11.400 11.400M17.700 4.300L6.300 15.700', 'cross-circ'], fork: [diz('Separar ou juntar'), 'M3 8.500h18v3H3z', 'fork'], hourglass: [diz('Intercalar'), 'M6 3h12L6 17h12z', 'hourglass'], bolt: [diz('Comunicação'), 'M14.500 2L7 11h5l-2.500 7L17 9h-5z', 'bolt'], tri: [diz('Extrair'), 'M12 3l9 14H3z', 'tri'], 'flip-tri': [diz('Arquivo manual'), 'M3 3h18l-9 14z', 'flip-tri'],
  brace: [diz('Comentário'), 'M8 3c-2.500 0-2.500 1-2.500 3.500S4.500 10 3 10c1.500 0 2.500 1 2.500 3.500S5.500 17 8 17M11.500 6.500H21M11.500 10H21M11.500 13.500H17', 'brace'], 'brace-r': [diz('Comentário à direita'), 'M16 3c2.500 0 2.500 1 2.500 3.500S19.500 10 21 10c-1.500 0-2.500 1-2.500 3.500S18.500 17 16 17M3 6.500h9.500M3 10h9.500M3 13.500H9', 'brace-r'], braces: [diz('Entre chaves'), 'M7 3C4.500 3 4.500 4 4.500 6.500S3.500 10 2 10c1.500 0 2.500 1 2.500 3.500S4.500 17 7 17M17 3c2.500 0 2.500 1 2.500 3.500S20.500 10 22 10c-1.500 0-2.500 1-2.500 3.500S19.500 17 17 17M8.500 8h7M8.500 12h7', 'braces'], bang: [diz('Destaque§forma'), 'M12 1.500l2 3.600 4.600-1.600-.6 4.300 4 2.200-4 2.200.6 4.300-4.600-1.600-2 3.600-2-3.600-4.600 1.600.6-4.300-4-2.200 4-2.200-.6-4.300L10 5.100z', 'bang'], cloud: [diz('Nuvem'), 'M7 16a4 4 0 0 1-.500-8 5.500 5.500 0 0 1 10.500-1 4.500 4.500 0 0 1 0 9z', 'cloud'],
  person: [diz('Pessoa'), 'M15 5.500a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM4.500 17c0-4 3-6 7.500-6s7.500 2 7.500 6z', 'person', '11.17'], browser: [diz('Navegador'), 'M2 3h20v14H2zM2 7h20M4.800 5h.01M7.300 5h.01', 'browser', '11.17'], console: [diz('Terminal'), 'M2 3h20v14H2zM5.500 7.500L8.500 10l-3 2.500M11.500 13H16', 'console', '11.17']
};
const GALLERY = [[diz('Básicos'), ['rect', 'round', 'stadium', 'diamond', 'circle', 'dbl', 'hex', 'flag', 'text']], [diz('Processos'), ['sub', 'para', 'para2', 'trap', 'trap2', 'sl-rect', 'lin-rect', 'div-rect', 'tag-rect', 'st-rect', 'notch-rect', 'notch-pent', 'delay', 'curv-trap']], [diz('Dados'), ['cyl', 'lin-cyl', 'h-cyl', 'bow-rect', 'win-pane', 'datastore', 'bucket']], [diz('Documentos'), ['doc', 'docs', 'lin-doc', 'tag-doc', 'tape', 'folder']], [diz('Pontos e sinais'), ['sm-circ', 'fr-circ', 'f-circ', 'cross-circ', 'fork', 'hourglass', 'bolt', 'tri', 'flip-tri']], [diz('Comentários'), ['brace', 'brace-r', 'braces', 'bang', 'cloud']], [diz('Pessoas e telas'), ['person', 'browser', 'console']]];
const MUTE = new Set(['sm-circ', 'fr-circ', 'f-circ', 'cross-circ', 'fork', 'hourglass', 'bolt']); // formatos que não mostram texto
const ALIAS = {}; Object.entries(FORMS).forEach(([k, f]) => { ALIAS[f[2]] = k; });
Object.entries({ rect: 'proc process rectangle squareRect', round: 'event roundedRect', stadium: 'terminal pill', sub: 'subprocess subproc framed-rectangle subroutine', cyl: 'db database cylinder', datastore: 'data-store', folder: 'directory', circle: 'circ', diamond: 'decision diamond question', hex: 'hexagon prepare', para: 'lean-right in-out lean_right', para2: 'lean-left out-in lean_left', trap: 'priority trapezoid-bottom trapezoid', trap2: 'manual trapezoid-top inv-trapezoid inv_trapezoid', dbl: 'double-circle doublecircle', 'notch-rect': 'card notched-rectangle', 'lin-rect': 'lined-rectangle lined-process lin-proc shaded-process', 'sm-circ': 'start small-circle', 'fr-circ': 'stop framed-circle', fork: 'join', hourglass: 'collate', brace: 'comment brace-l', bolt: 'com-link lightning-bolt', doc: 'document', delay: 'half-rounded-rectangle', 'h-cyl': 'das horizontal-cylinder', 'lin-cyl': 'disk lined-cylinder', 'curv-trap': 'curved-trapezoid display', 'div-rect': 'div-proc divided-rectangle divided-process', tri: 'extract triangle', 'win-pane': 'internal-storage window-pane', 'f-circ': 'junction filled-circle', 'notch-pent': 'loop-limit notched-pentagon', 'flip-tri': 'manual-file flipped-triangle', 'sl-rect': 'manual-input sloped-rectangle', docs: 'documents st-doc stacked-document', 'st-rect': 'procs processes stacked-rectangle', 'bow-rect': 'stored-data bow-tie-rectangle', 'cross-circ': 'summary crossed-circle', 'tag-doc': 'tagged-document', 'tag-rect': 'tagged-rectangle tag-proc tagged-process', tape: 'paper-tape', flag: 'rect_left_inv_arrow', 'lin-doc': 'lined-document' }).forEach(([k, v]) => v.split(' ').forEach(a => { ALIAS[a] = k; }));
const SHAPES = {
  flow: ['rect', 'round', 'stadium', 'diamond', 'cyl', 'para', 'hex', 'sub', 'circle', 'flag'].map(k => [k, FORMS[k][0], FORMS[k][1]]),
  state: [['state', diz('Estado'), 'M6 4h12a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z'], ['choice', diz('Decisão'), 'M12 2l9 8-9 8-9-8z'], ['start', diz('Início'), 'M16 10a4 4 0 1 1-8 0 4 4 0 0 1 8 0z'], ['end', diz('Fim'), 'M18 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0zM14.500 10a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z']],
  class: [['class', diz('Classe'), 'M3 2.500h18v15H3zM3 7h18M3 12h18']], er: [['entity', diz('Entidade'), 'M3 3h18v14H3zM3 7.500h18M11 7.500V17']],
  seq: [['participant', diz('Participante'), 'M3 5h18v10H3z'], ['actor', diz('Pessoa'), 'M14.500 5a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM12 7.500V13M7.500 9.500h9M12 13l-4 5M12 13l4 5']],
  mind: [['none', diz('Texto'), 'M5 5h14M12 5v11'], ['rect', diz('Retângulo'), 'M2 4h20v12H2z'], ['round', diz('Arredondado'), 'M8 4h8a6 6 0 0 1 0 12H8A6 6 0 0 1 8 4z'], ['circle', diz('Círculo'), 'M20 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0z'], ['cloud', diz('Nuvem'), 'M7 16a4 4 0 0 1-.500-8 5.500 5.500 0 0 1 10.500-1 4.500 4.500 0 0 1 0 9z'], ['hex', diz('Hexágono'), 'M6 4h12l4 6-4 6H6l-4-6z']]
};
const ID = '[\\p{L}\\p{N}_]+(?:[-.](?![-.>=])[\\p{L}\\p{N}_]+)*';
const un = t => t.replace(/#quot;/g, '"').replace(/<br\s*\/?>/gi, '\n'), qt = t => '"' + t.replace(/"/g, '#quot;').replace(/\n/g, '<br/>') + '"';
const fine = t => /^[\p{L}\p{N}][\p{L}\p{N} .,!?'-]*$/u.test(t) && !/\bend\b/.test(t) && !/^[ox]\b/.test(t);
// propriedades no formato @{ chave: valor }
const PROPS = '@\\{((?:"[^"]*"|\'[^\']*\'|[^"\'}])*)\\}';
const readProps = t => { const o = {}; for (const m of t.matchAll(/([\w-]+)\s*:\s*(?:"([^"]*)"|'([^']*)'|([^,]*))/g)) o[m[1]] = m[2] ?? m[3] ?? m[4].trim(); return o; };
const putProps = o => '@{ ' + Object.entries(o).map(([k, v]) => k + ': ' + (/^[\w-]+(\.\d+)?$/.test(v) && !/^(label|img|icon)$/.test(k) ? v : qt(String(v)))).join(', ') + ' }';
const has = o => !!o && Object.keys(o).length > 0;
function flowRef(s, M) {
  let m = s.match(new RegExp('^\\s*(' + ID + ')', 'u')); if (!m || m[1] === 'end') return null; const id = m[1]; let r = s.slice(m[0].length), sh, tx, px, cls;
  for (const k of SHO) {
    const [o, c] = SH[k]; if (!r.startsWith(o)) continue; const b = r.slice(o.length); let e, t;
    if (b[0] === '"') { e = b.indexOf('"', 1); if (e < 0 || !b.slice(e + 1).startsWith(c)) continue; t = b.slice(1, e); e++; } else { e = b.indexOf(c); if (e < 0 || /["[\](){}]/.test(b.slice(0, e))) continue; t = b.slice(0, e); }
    sh = k; tx = un(t.trim()); r = b.slice(e + c.length); break;
  }
  const klass = () => { if (m = r.match(/^:::([\w-]+)/)) { cls = m[1]; r = r.slice(m[0].length); } }; klass(); if (m = r.match(new RegExp('^\\s*' + PROPS))) { px = readProps(m[1]); r = r.slice(m[0].length); klass(); }
  if (!sh && /^[[({>@]/.test(r)) return null; if (px && px.shape && !ALIAS[px.shape]) return null;
  const n = M.nodes.get(id) || { id, text: id, shape: 'rect' }; if (sh) { n.shape = sh; n.text = tx; n.def = 1; }
  if (px) { const { shape, label, ...o } = px; if (shape) { n.shape = ALIAS[shape]; n.at = 1; n.def = 1; } if (o.img || o.icon) { n.shape = o.img ? 'img' : 'icon'; n.at = 1; n.def = 1; } if (label != null) { n.text = un(label); n.at = 1; n.def = 1; } if (has(o)) n.px = { ...n.px, ...o }; }
  if (cls) n.cls = cls; M.nodes.set(id, n); return { id, r };
}
function flowLink(s) {
  let m = s.match(/^\s*([\w-]+)@(?=[<xo]?(?:--|==|-\.|~~~))/), eid; if (m) { eid = m[1]; s = s.slice(m[0].length); }
  const kind = t => t[0] === '=' ? 'thick' : t[0] === '~' ? 'hidden' : t[1] === '.' ? 'dotted' : 'solid', size = (t, z) => Math.max(1, t[0] === '~' ? t.length - 2 : t.includes('.') ? t.replace(/-/g, '').length : t.length - (z ? 1 : 2));
  m = s.match(/^\s*([<xo]?)(--+|==+|-\.+-|~~~+)([>xo]?)\s*(?:\|([^|]*)\|)?/);
  if (m && (m[3] || m[2].length > 2)) return { eid, start: m[1], line: kind(m[2]), len: size(m[2], m[3]), end: m[3], label: un((m[4] || '').trim().replace(/^"|"$/g, '')), r: s.slice(m[0].length) };
  m = s.match(/^\s*([<xo]?)(--|==|-\.)\s*(?:"([^"]*)"|([^|"\n]+?))\s*(--+|==+|\.+-)([>xo]?)(?=\s|$|[\p{L}\p{N}_])/u);
  return m ? { eid, start: m[1], line: kind(m[2]), len: size(m[5], m[6]), end: m[6], label: un((m[3] ?? m[4]).trim()), r: s.slice(m[0].length) } : null;
}
const flowOp = e => { const n = (e.len || 1) - 1, x = c => c.repeat(n), a = e.start || '', z = e.end || ''; return (e.eid ? e.eid + '@' : '') + (e.line === 'hidden' ? '~~~' + x('~') : e.line === 'dotted' ? a + '-.' + x('.') + '-' + z : e.line === 'thick' ? a + '==' + x('=') + (z || '=') : a + '--' + x('-') + (z || '-')); };
const REL = '<\\|--|--\\|>|\\*--|--\\*|o--|--o|<--|-->|--|<\\|\\.\\.|\\.\\.\\|>|<\\.\\.|\\.\\.>|\\.\\.', CN = '`[^`]+`|[\\p{L}\\p{N}_~-]+?', EN = '"[^"]+"|[\\p{L}\\p{N}_-]+';
const rx = (s, f = 'u') => new RegExp('^' + s + '$', f);
const RX = { cls: rx('class\\s+(' + CN + ')(?:\\["([^"]*)"\\])?\\s*(\\{)?\\s*(\\})?'), rel: rx('(' + CN + ')\\s*(?:"([^"]*)"\\s*)?(' + REL + ')\\s*(?:"([^"]*)"\\s*)?(' + CN + ')\\s*(?::\\s*(.*))?'), mem: rx('(' + CN + ')\\s*:\\s*(.+)'),
  ent: rx('(' + EN + ')\\s*(?:\\[\\s*"?([^\\]"]+)"?\\s*\\])?\\s*(\\{)?\\s*(\\})?'), er: rx('(' + EN + ')\\s*([|}][|o](?:--|\\.\\.)[|o][|{])\\s*(' + EN + ')\\s*(?::\\s*(.*))?'), msg: rx('(.+?)\\s*(<<-->>|<<->>|-->>|->>|--x|-x|--\\)|-\\)|-->|->)\\s*([+-]?)\\s*([^:]+?)\\s*:\\s*(.*)') };
const unq = s => s.replace(/^"|"$/g, '');
const READ = {
  flow(M, L0) {
    const st = [], inn = [], eids = new Map(), L = [], half = l => !/^\s*%%/.test(l) && (l.match(/"/g) || []).length % 2, open = l => /@\{[^}]*$/.test(l.replace(/"[^"]*"/g, '')), P = new RegExp('^(' + ID + ')' + PROPS + '$', 'u'); L0.forEach(l => { const k = L.length - 1; if (k >= 0 && half(L[k])) L[k] += '<br/>' + l.trim(); else if (k >= 0 && open(L[k])) L[k] += ', ' + l.trim(); else L.push(l); });
    const says = id => { if (st.length) inn[inn.length - 1].add(id); }, close = () => { const g = st.pop(); inn.pop().forEach(x => { if (x !== g && !M.par.has(x)) M.par.set(x, g); }); says(g); return g; };
    for (const l0 of L) for (const l of l0.match(/(?:"[^"]*"|#\w+;|[^;"]|")+/g) || []) {
      const s = l.trim(); if (!s) continue; let m;
      if (/^subgraph\b/.test(s)) {
        const r = s.slice(8).trim(); m = r.match(/^([^\s["]+)\s*\[\s*(.*?)\s*\]$/); let id = m ? m[1] : '', title = un(unq(m ? m[2] : r)); if (!m && new RegExp('^' + ID + '$', 'u').test(title)) id = title; if (!id) { let n = 1; while (M.groups.has(id = diz('grupo') + n) || M.nodes.has(id)) n++; }
        M.groups.set(id, { id, title }); st.push(id); inn.push(new Set()); M.items.push({ k: 'sub', id }); continue;
      }
      if (s === 'end') { if (st.length) M.items.push({ k: 'end', id: close() }); else M.items.push({ k: 'raw', s }); continue; }
      if (st.length && (m = s.match(/^direction\s+(TB|TD|BT|LR|RL)$/))) { M.groups.get(st[st.length - 1]).dir = m[1] === 'TD' ? 'TB' : m[1]; continue; }
      if (m = s.match(/^style\s+(\S+)\s+(.+)$/)) { M.items.push({ k: 'style', id: m[1], s: m[2] }); continue; }
      if (m = s.match(/^click\s+(\S+)\s+(?:href\s+)?"([^"]*)"(?:\s+"([^"]*)")?(?:\s+(_\w+))?$/)) { M.items.push({ k: 'click', id: m[1], url: m[2], tip: un(m[3] || ''), target: m[4] || '' }); continue; }
      if (m = s.match(/^click\s+(\S+)\s+((?:call\s+)?[\w$.]+(?:\([^)]*\))?)(?:\s+"([^"]*)")?$/)) { M.items.push({ k: 'click', id: m[1], fn: m[2], tip: un(m[3] || '') }); continue; }
      if (/^(%%|direction\b|classDef\b|class\s|click\b|linkStyle\b|accTitle|accDescr)/.test(s)) { M.items.push({ k: 'raw', s }); continue; }
      if (m = s.match(P)) { const e = eids.get(m[1]), g = !e && M.groups.get(m[1]); if (e || g) { const t = e || g; t.px = { ...t.px, ...readProps(m[2]) }; if (g) says(m[1]); continue; } }
      const grp = r => { const a = []; for (;;) { const n = flowRef(r, M); if (!n) return null; a.push(n.id); r = n.r; const q = r.match(/^\s*&\s*/); if (!q) return { a, r }; r = r.slice(q[0].length); } };
      const had = new Map([...M.nodes].map(([k, v]) => [k, { ...v }])), add = []; let g = grp(s), ok = !!g;
      if (g && !g.r.trim()) g.a.forEach(id => add.push({ k: 'node', id }));
      while (ok && g.r.trim()) { const e = flowLink(g.r), h = e && grp(e.r); if (!h) { ok = false; break; } const { r, eid, ...o } = e; g.a.forEach((a, x) => h.a.forEach((b, y) => { const it = { k: 'edge', a, b, ...o }; if (eid && x === g.a.length - 1 && !y) it.eid = eid; add.push(it); })); g = h; }
      if (!ok) { M.nodes = had; M.items.push({ k: 'raw', s }); continue; }
      add.forEach(i => { if (i.eid) eids.set(i.eid, i); (i.k === 'node' ? [i.id] : [i.a, i.b]).forEach(says); }); M.items.push(...add);
    }
    while (st.length) M.items.push({ k: 'end', id: close() });
    M.groups.forEach((g, id) => { M.nodes.delete(id); M.subs.set(id, new Set()); }); M.items = M.items.filter(i => !(i.k === 'node' && M.groups.has(i.id)));
    M.nodes.forEach((n, id) => { for (let g = M.par.get(id); g; g = M.par.get(g)) M.subs.get(g).add(id); });
  },
  state(M, L) {
    let note = false; const N = (id, o) => { const n = M.nodes.get(id) || { id, text: id, shape: 'state' }; Object.assign(n, o); M.nodes.set(id, n); return n; }, pt = (x, side) => { if (x !== '[*]') { N(x); return x; } const id = side ? '[*]e' : '[*]s'; N(id, { text: '', shape: side ? 'end' : 'start' }); return id; };
    for (const l of L) { const s = l.trim(); if (!s) continue; let m;
      if (note) { M.items.push({ k: 'raw', s }); if (/^end note$/.test(s)) note = false; continue; }
      if (/^note\b/.test(s)) { note = !/:/.test(s); M.items.push({ k: 'raw', s }); continue; }
      if (m = s.match(/^style\s+(\S+)\s+(.+)$/)) { M.items.push({ k: 'style', id: m[1], s: m[2] }); continue; }
      if (m = s.match(/^state\s+"([^"]*)"\s+as\s+([^\s{]+)$/)) { N(m[2], { text: m[1] }); M.items.push({ k: 'node', id: m[2] }); continue; }
      if (m = s.match(/^state\s+(\S+)\s+<<(choice|fork|join)>>$/)) { N(m[1], { shape: m[2], text: '' }); M.items.push({ k: 'node', id: m[1] }); continue; }
      if (m = s.match(/^(\[\*\]|[^\s:{}-][^\s:{}]*?)\s*-->\s*(\[\*\]|[^\s:{}]+)\s*(?::\s*(.*))?$/)) { M.items.push({ k: 'edge', a: pt(m[1], 0), b: pt(m[2], 1), label: m[3] || '' }); continue; }
      if (/^(%%|direction\b|classDef\b|class\s|state\b|[{}]|--$|hide\b|scale\b)/.test(s)) { M.items.push({ k: 'raw', s }); continue; }
      if (m = s.match(/^([^\s:]+)\s*:\s*(.+)$/)) { N(m[1], { text: m[2] }); M.items.push({ k: 'node', id: m[1] }); continue; }
      if (/^[^\s:{}"]+$/.test(s)) { N(s); M.items.push({ k: 'node', id: s }); continue; }
      M.items.push({ k: 'raw', s });
    }
  },
  class(M, L) {
    let open = null; const N = id => { const n = M.nodes.get(id) || { id, text: id.replace(/`/g, ''), shape: 'class', mem: [] }; M.nodes.set(id, n); return n; };
    for (const l of L) { const s = l.trim(); if (!s) continue; let m;
      if (open) { if (s === '}') open = null; else open.mem.push(s); continue; }
      if (m = s.match(/^style\s+(\S+)\s+(.+)$/)) { M.items.push({ k: 'style', id: m[1], s: m[2] }); continue; }
      if (/^(%%|direction\b|classDef\b|cssClass\b|note\b|namespace\b|<<|click\b|link\b|callback\b|[{}])/.test(s)) { M.items.push({ k: 'raw', s }); continue; }
      if (m = s.match(RX.cls)) { const n = N(m[1]); if (m[2]) { n.text = m[2]; n.lab = 1; } M.items.push({ k: 'node', id: m[1] }); if (m[3] && !m[4]) open = n; continue; }
      if (m = s.match(RX.rel)) { N(m[1]); N(m[5]); M.items.push({ k: 'edge', a: m[1], b: m[5], c1: m[2] || '', op: m[3], c2: m[4] || '', label: m[6] || '' }); continue; }
      if (m = s.match(RX.mem)) { N(m[1]).mem.push(m[2]); if (!M.items.some(i => i.k === 'node' && i.id === m[1])) M.items.push({ k: 'node', id: m[1] }); continue; }
      M.items.push({ k: 'raw', s });
    }
  },
  er(M, L) {
    let open = null; const N = id => { const n = M.nodes.get(id) || { id, text: id, shape: 'entity', mem: [] }; M.nodes.set(id, n); return n; };
    for (const l of L) { const s = l.trim(); if (!s) continue; let m;
      if (open) { if (s === '}') open = null; else open.mem.push(s); continue; }
      if (m = s.match(/^style\s+(\S+)\s+(.+)$/)) { M.items.push({ k: 'style', id: m[1], s: m[2] }); continue; }
      if (/^(%%|direction\b|classDef\b|class\s)/.test(s)) { M.items.push({ k: 'raw', s }); continue; }
      if (m = s.match(RX.er)) { const a = unq(m[1]), b = unq(m[3]); N(a); N(b); M.items.push({ k: 'edge', a, b, op: m[2], label: unq(m[4] || '') }); continue; }
      if (m = s.match(RX.ent)) { const n = N(unq(m[1])); if (m[2]) { n.text = m[2]; n.lab = 1; } M.items.push({ k: 'node', id: n.id }); if (m[3] && !m[4]) open = n; continue; }
      M.items.push({ k: 'raw', s });
    }
  },
  seq(M, L) {
    const N = (id, o) => { const n = M.nodes.get(id) || { id, text: id, shape: 'participant' }; Object.assign(n, o); M.nodes.set(id, n); };
    for (const l of L) { const s = l.trim(); if (!s) continue; let m;
      if (m = s.match(/^(participant|actor)\s+(.+?)(?:\s+as\s+(.+))?$/)) { N(m[2], { text: un(m[3] || m[2]), shape: m[1] }); M.items.push({ k: 'node', id: m[2] }); continue; }
      if (/^(%%|Note\b|note\b|loop\b|alt\b|else\b|opt\b|par\b|and\b|critical\b|option\b|break\b|rect\b|end$|activate\b|deactivate\b|autonumber\b|title\b|box\b|create\b|destroy\b|links?\b)/.test(s)) { M.items.push({ k: 'raw', s }); continue; }
      if (m = s.match(RX.msg)) { N(m[1]); N(m[4]); M.items.push({ k: 'edge', a: m[1], op: m[2], act: m[3], b: m[4], label: un(m[5]) }); continue; }
      M.items.push({ k: 'raw', s });
    }
  },
  mind(M, L) {
    const st = []; let i = 0; const W = [['circle', '((', '))'], ['bang', '))', '(('], ['hex', '{{', '}}'], ['cloud', ')', '('], ['round', '(', ')'], ['rect', '[', ']']];
    for (const l of L) { const s = l.trim(); if (!s) continue; const last = M.items[M.items.length - 1];
      if (/^(%%|:::|::icon)/.test(s)) { if (last && !/^%%/.test(s)) (last.x = last.x || []).push(s); continue; }
      const ind = l.match(/^\s*/)[0].replace(/\t/g, '    ').length; while (st.length && st[st.length - 1] >= ind) st.pop(); st.push(ind);
      const n = { id: 'node_' + i++, text: s, shape: 'none', lv: st.length - 1, pid: '' };
      for (const [k, o, c] of W) { const a = s.indexOf(o); if (a < 0 || !s.endsWith(c) || s.length < a + o.length + c.length || /[()[\]{}]/.test(s.slice(0, a))) continue; n.shape = k; n.pid = s.slice(0, a).trim(); n.text = s.slice(a + o.length, s.length - c.length).trim().replace(/^"|"$/g, ''); break; }
      n.text = un(n.text); if (n.lv === 0 && M.items.length) n.lv = 1; M.nodes.set(n.id, n); const it = { k: 'node', id: n.id }; M.items.push(it);
    }
  }
};
const WRITE = {
  flow(M) {
    const seen = new Set(), out = [], inn = [new Set()]; let d = 1, late = [];
    const def = id => { // o que escrever na primeira vez que o objeto aparece
      const n = M.nodes.get(id); if (!n || seen.has(id)) return null; seen.add(id); const b = !n.at && SH[n.shape], c = n.cls ? ':::' + n.cls : '', px = { ...n.px };
      if (b) return [id + (n.shape === 'rect' && n.text === id && !n.def ? '' : b[0] + (fine(n.text) ? n.text : qt(n.text || ' ')) + b[1]) + c + (has(px) ? putProps(px) : ''), 0];
      const o = { ...(FORMS[n.shape] ? { shape: FORMS[n.shape][2] } : {}), ...(n.text && n.text !== id ? { label: n.text } : {}), ...px }; return [id + c + putProps(o), 1];
    };
    const say = id => { inn[inn.length - 1].add(id); const t = def(id); if (!t) return id; if (!t[1]) return t[0]; late.push(t[0]); return id; }, flush = () => { late.forEach(x => out.push('  '.repeat(d) + x)); late = []; }, wait = [];
    for (const i of M.items) {
      if (i.k === 'end') { d = Math.max(1, d - 1); inn.pop(); if (!inn.length) inn.push(new Set()); const g = M.groups.get(i.id); out.push('  '.repeat(d) + 'end'); if (g && has(g.px)) out.push('  '.repeat(d) + g.id + putProps(g.px)); inn[inn.length - 1].add(i.id); }
      const p = '  '.repeat(d);
      if (i.k === 'sub') { const g = M.groups.get(i.id); out.push(p + 'subgraph ' + g.id + (g.title === g.id ? '' : ' [' + (fine(g.title) ? g.title : qt(g.title || ' ')) + ']')); d++; inn.push(new Set()); if (g.dir) out.push(p + '  direction ' + g.dir); }
      if (i.k === 'raw') out.push(p + i.s);
      if (i.k === 'node' && (!seen.has(i.id) || (d > 1 && !inn[inn.length - 1].has(i.id)))) { const t = def(i.id); inn[inn.length - 1].add(i.id); out.push(p + (t ? t[0] : i.id)); }
      if (i.k === 'edge') { const a = say(i.a); out.push(p + a + ' ' + flowOp(i) + (i.label ? '|' + (fine(i.label) ? i.label : qt(i.label)) + '|' : '') + ' ' + say(i.b)); flush(); if (i.eid && has(i.px)) wait.push(i.eid + putProps(i.px)); }
      if (i.k === 'style') out.push(p + 'style ' + i.id + ' ' + i.s);
      if (i.k === 'click') out.push(p + 'click ' + i.id + ' ' + (i.url ? 'href ' + qt(i.url) + (i.tip ? ' ' + qt(i.tip) : '') + (i.target ? ' ' + i.target : '') : (i.fn || 'callback') + (i.tip ? ' ' + qt(i.tip) : '')));
      if (d === 1 && wait.length) out.push(...wait.splice(0).map(x => '  ' + x));
    } return out;
  },
  state(M) {
    const out = [], nm = id => id.startsWith('[*]') ? '[*]' : id; let d = 1;
    for (const i of M.items) { if (i.k === 'raw' && i.s === '}') d = Math.max(1, d - 1); const p = '  '.repeat(d), n = M.nodes.get(i.id);
      if (i.k === 'raw') { out.push(p + i.s); if (/\{$/.test(i.s)) d++; }
      if (i.k === 'node' && n && !i.id.startsWith('[*]')) out.push(p + (/choice|fork|join/.test(n.shape) ? 'state ' + i.id + ' <<' + n.shape + '>>' : n.text !== i.id ? 'state "' + n.text.replace(/"/g, "'").replace(/\n/g, ' ') + '" as ' + i.id : i.id));
      if (i.k === 'edge') out.push(p + nm(i.a) + ' --> ' + nm(i.b) + (i.label ? ' : ' + i.label.replace(/\n/g, ' ') : ''));
      if (i.k === 'style') out.push(p + 'style ' + i.id + ' ' + i.s);
    } return out;
  },
  class(M) {
    const out = [], done = new Set(); for (const i of M.items) { const n = M.nodes.get(i.id);
      if (i.k === 'raw') out.push('  ' + i.s);
      if (i.k === 'node' && n && !done.has(i.id)) { done.add(i.id); const h = '  class ' + i.id + (n.lab ? '["' + n.text.replace(/"/g, "'") + '"]' : ''); if (n.mem.length) out.push(h + ' {', ...n.mem.map(m => '    ' + m), '  }'); else out.push(h); }
      if (i.k === 'edge') out.push('  ' + i.a + (i.c1 ? ' "' + i.c1 + '"' : '') + ' ' + i.op + (i.c2 ? ' "' + i.c2 + '"' : '') + ' ' + i.b + (i.label ? ' : ' + i.label.replace(/\n/g, ' ') : ''));
      if (i.k === 'style') out.push('  style ' + i.id + ' ' + i.s);
    } return out;
  },
  er(M) {
    const out = [], done = new Set(), q = s => /^[\p{L}\p{N}_-]+$/u.test(s) ? s : '"' + s + '"'; for (const i of M.items) { const n = M.nodes.get(i.id);
      if (i.k === 'raw') out.push('  ' + i.s);
      if (i.k === 'node' && n && !done.has(i.id)) { done.add(i.id); const h = '  ' + q(i.id) + (n.lab ? '["' + n.text.replace(/["\]]/g, "'") + '"]' : ''); if (n.mem.length) out.push(h + ' {', ...n.mem.map(m => '    ' + m), '  }'); else out.push(h); }
      if (i.k === 'edge') out.push('  ' + q(i.a) + ' ' + i.op + ' ' + q(i.b) + ' : ' + (/^[\p{L}\p{N}_]+$/u.test(i.label) ? i.label : '"' + i.label.replace(/["\n]/g, ' ') + '"'));
      if (i.k === 'style') out.push('  style ' + i.id + ' ' + i.s);
    } return out;
  },
  seq(M) {
    let d = 1; const out = []; for (const i of M.items) { if (i.k === 'raw' && /^(end|else|and|option)\b/.test(i.s)) d = Math.max(1, d - 1); const p = '  '.repeat(d), n = M.nodes.get(i.id);
      if (i.k === 'raw') { out.push(p + i.s); if (/^(loop|alt|else|opt|par|and|critical|option|break|rect|box)\b/.test(i.s)) d++; }
      if (i.k === 'node' && n) out.push(p + (n.shape === 'actor' ? 'actor ' : 'participant ') + i.id + (n.text !== i.id ? ' as ' + n.text.replace(/\n/g, '<br/>') : ''));
      if (i.k === 'edge') out.push(p + i.a + i.op + (i.act || '') + i.b + ': ' + (i.label || ' ').replace(/[\n;]/g, m => m === ';' ? ',' : '<br/>'));
    } return out;
  },
  mind(M) {
    const W = { circle: ['((', '))'], bang: ['))', '(('], hex: ['{{', '}}'], cloud: [')', '('], round: ['(', ')'], rect: ['[', ']'] };
    return M.items.filter(i => i.k === 'node').flatMap(i => { const n = M.nodes.get(i.id), p = '  '.repeat(n.lv + 1), bad = /[()[\]{}"\n]/.test(n.text) || !n.text.trim(), sh = n.shape === 'none' && bad ? 'rect' : n.shape, t = n.text.replace(/\n/g, '<br/>').replace(/"/g, "'"); return [p + (sh === 'none' ? t : n.pid + W[sh][0] + (bad ? '"' + (t.trim() || ' ') + '"' : t) + W[sh][1]), ...(i.x || []).map(x => p + x)]; });
  }
};
// começo do código (entre ---): só mexemos em "layout" e "grid"
function fmTree(L) { const root = { i: -1, kids: [] }, st = [root]; L.forEach(l => { if (!l.trim()) return; const i = l.match(/^\s*/)[0].length; while (st.length > 1 && st[st.length - 1].i >= i) st.pop(); const n = { i, s: l.trim(), kids: [] }; st[st.length - 1].kids.push(n); st.push(n); }); return root; }
const fmKid = (n, k) => n && n.kids.find(x => x.s.replace(/["']/g, '').startsWith(k + ':')), fmOut = (n, d) => n.kids.flatMap(k => ['  '.repeat(d) + k.s, ...fmOut(k, d + 1)]), fmCut = pre => { const a = pre.findIndex(l => l.trim() === '---'), b = a < 0 ? -1 : pre.findIndex((l, i) => i > a && l.trim() === '---'); return b < 0 ? null : [pre.slice(a + 1, b), pre.slice(b + 1)]; };
const GKEY = { '[*]s': 'root_start', '[*]e': 'root_end' }, gkey = id => GKEY[id] || id, gid_ = k => Object.keys(GKEY).find(x => GKEY[x] === k) || k;
function fmGrid(pre) { const c = fmCut(pre), cf = c && fmKid(fmTree(c[0]), 'config'); if (!cf) return null; const l = fmKid(cf, 'layout'); if (!l || !/^["']?layout["']?:\s*["']?grid["']?$/.test(l.s)) return null; const p = fmKid(fmKid(cf, 'grid'), 'placements'), G = {}; if (p) p.kids.forEach(k => { const m = k.s.match(/^(?:"([^"]+)"|'([^']+)'|([^:]+)):\s*\{(.*)\}$/), o = m && readProps(m[4]); if (o && o.row != null && o.column != null) G[gid_(m[1] || m[2] || m[3].trim())] = { r: +o.row, c: +o.column }; }); return G; }
function fmSet(pre, G) {
  const c = fmCut(pre) || [[], pre], T = fmTree(c[0]); let cf = fmKid(T, 'config'); const g0 = fmKid(cf, 'grid');
  if (cf) { cf.kids = cf.kids.filter(k => k !== fmKid(cf, 'layout') || !/grid/.test(k.s)); if (g0) { g0.kids = g0.kids.filter(k => k !== fmKid(g0, 'placements')); if (!G || !g0.kids.length) cf.kids = cf.kids.filter(k => k !== g0); } }
  if (G) { if (!cf) T.kids.push(cf = { s: 'config:', kids: [] }); let g = fmKid(cf, 'grid'); if (!g) cf.kids.push(g = { s: 'grid:', kids: [] }); cf.kids = [{ s: 'layout: grid', kids: [] }, ...cf.kids.filter(k => !/^["']?layout/.test(k.s))]; g.kids.push({ s: 'placements:', kids: Object.entries(G).map(([k, v]) => { k = gkey(k); return { s: (/^[\p{L}_][\p{L}\p{N}_-]*$/u.test(k) && !/^(true|false|null)$/i.test(k) ? k : '"' + k + '"') + ': { row: ' + v.r + ', column: ' + v.c + ' }', kids: [] }; }) }); }
  else if (cf && !cf.kids.length) T.kids = T.kids.filter(k => k !== cf); return T.kids.length ? ['---', ...fmOut(T, 0), '---', ...c[1]] : c[1];
}
function parseM(src) {
  const kind = kindOf(src), L = src.replace(/\s+$/, '').split('\n'), h = headAt(L), M = { kind, pre: L.slice(0, h).filter(l => l.trim()), head: (L[h] || '').trim(), items: [], nodes: new Map(), groups: new Map(), par: new Map(), subs: new Map(), pos: null, grid: null }; if (!READ[kind]) return M;
  const body = L.slice(h + 1); if (kind === 'flow') { const m = M.head.match(/^((?:flowchart|graph)(?:-\w+)?\s*\w*)\s*;(.*)$/); if (m) { M.head = m[1]; body.unshift(m[2]); } }
  const p = body.findIndex(l => /^\s*%% layout /.test(l)); if (p >= 0) { M.pos = {}; body[p].trim().slice(10).split(' ').forEach(x => { const m = x.match(/^(.+):(-?[\d.]+),(-?[\d.]+)$/); if (m) M.pos[decodeURIComponent(m[1])] = { x: +m[2], y: +m[3] }; }); body.splice(p, 1); }
  READ[kind](M, body); M.grid = fmGrid(M.pre); M.fm = !!M.grid; if (M.grid) { M.pos = null; const take = (o, id) => { if (o.px && o.px.row != null && o.px.column != null) { M.grid[id] = { r: +o.px.row, c: +o.px.column }; delete o.px.row; delete o.px.column; } }; M.nodes.forEach(take); M.groups.forEach(take); } return M;
}
function genM(M) {
  const ok = k => M.nodes.has(k) || M.groups.has(k), pos = M.pos && Object.keys(M.pos).filter(ok).map(k => encodeURIComponent(k) + ':' + Math.round(M.pos[k].x) + ',' + Math.round(M.pos[k].y)), G = M.grid && Object.fromEntries(Object.entries(M.grid).filter(([k]) => ok(k)));
  return [...(G || M.fm ? fmSet(M.pre, G) : M.pre), M.head, ...WRITE[M.kind](M), ...(pos && pos.length ? ['  %% layout ' + pos.join(' ')] : [])].join('\n');
}
/* ---- operações do editor sobre o modelo ---- */
const edgesOf = M => M.items.filter(i => i.k === 'edge');
const OPS = {
  newId(M, base) { let k = 0, id; if (M.kind === 'flow') { do { id = k < 26 ? String.fromCharCode(65 + k) : 'N' + (k - 25); k++; } while (M.nodes.has(id) || M.groups.has(id)); return id; } do { k++; id = base + (k > 1 ? k : ''); } while (M.nodes.has(id)); return id; },
  add(M, shape, text, o = {}) {
    const k = M.kind; if (k === 'mind') {
      const par = o.parent && M.nodes.get(o.parent), first = M.items[0]; const p = par || (first && M.nodes.get(first.id)), at = p ? M.items.findIndex(i => i.id === p.id) : -1; let e = at + 1; if (p) while (e < M.items.length && M.nodes.get(M.items[e].id).lv > p.lv) e++;
      const id = 'new' + M.items.length, n = { id, text: text || diz('Nova ideia'), shape: shape || 'none', lv: p ? p.lv + 1 : 0, pid: '' }; M.nodes.set(id, n); M.items.splice(p ? e : 0, 0, { k: 'node', id }); return OPS.renum(M)[id];
    }
    if (k === 'state' && (shape === 'start' || shape === 'end')) { const id = shape === 'start' ? '[*]s' : '[*]e'; M.nodes.set(id, { id, text: '', shape }); return id; }
    const base = { flow: '', state: shape === 'choice' ? diz('decisao') : diz('Estado§novo'), class: diz('Classe§novo'), er: diz('ENTIDADE'), seq: shape === 'actor' ? diz('Pessoa') : diz('Parte') }[k], id = OPS.newId(M, base);
    const label = text ?? (k === 'flow' ? (MUTE.has(shape) ? id : (FORMS[shape] || [diz('Etapa')])[0]) : id), n = { id, text: k === 'state' && shape === 'choice' ? '' : label, shape, mem: [], def: 1, at: k === 'flow' && !SH[shape] ? 1 : 0 }; if ((k === 'class' || k === 'er') && label !== id) n.lab = 1;
    M.nodes.set(id, n); const it = { k: 'node', id };
    if (k === 'seq') { OPS.declare(M); let e = 0; M.items.forEach((i, x) => { if (i.k === 'node') e = x + 1; }); M.items.splice(e, 0, it); } else OPS.put(M, it, o.in); return id;
  },
  renum(M) { const map = {}, N = new Map(); M.items.filter(i => i.k === 'node').forEach((i, x) => { const id = 'node_' + x, n = M.nodes.get(i.id); map[i.id] = id; N.set(id, { ...n, id }); i.id = id; }); M.nodes = N; return map; },
  declare(M) { const had = M.items.filter(i => i.k === 'node').map(i => i.id); if (had.length === M.nodes.size) return; M.items = [...[...M.nodes.keys()].map(id => ({ k: 'node', id })), ...M.items.filter(i => i.k !== 'node')]; },
  link(M, a, b) {
    const k = M.kind; if (k === 'mind') { OPS.move(M, b, a); return; }
    if (k === 'state' && (a === '[*]e' || b === '[*]s')) [a, b] = [b, a]; const it = { k: 'edge', a, b, label: '' };
    if (k === 'flow') Object.assign(it, { line: 'solid', start: '', end: '>' }); if (k === 'class') Object.assign(it, { op: '-->', c1: '', c2: '' }); if (k === 'er') Object.assign(it, { op: '||--o{', label: 'tem' }); if (k === 'seq') Object.assign(it, { op: '->>', act: '', label: diz('Mensagem') });
    const n = M.items.findIndex(i => i.k === 'node' && i.id === b), e = OPS.tail(M);
    if (k === 'flow' && n >= 0 && n === e - 1) M.items[n] = it; else M.items.splice(e, 0, it); return edgesOf(M).indexOf(it);
  },
  move(M, id, to) { const at = M.items.findIndex(i => i.id === id), n = M.nodes.get(id), p = M.nodes.get(to); if (at <= 0 || !p) return id; let e = at + 1; while (e < M.items.length && M.nodes.get(M.items[e].id).lv > n.lv) e++; const cut = M.items.slice(at, e); if (cut.some(i => i.id === to)) return id; M.items.splice(at, e - at); const d = p.lv + 1 - n.lv; cut.forEach(i => { M.nodes.get(i.id).lv += d; }); let t = M.items.findIndex(i => i.id === to) + 1; while (t < M.items.length && M.nodes.get(M.items[t].id).lv > p.lv) t++; M.items.splice(t, 0, ...cut); return OPS.renum(M)[id]; },
  del(M, id) {
    if (M.kind === 'mind') { const at = M.items.findIndex(i => i.id === id), n = M.nodes.get(id); let e = at + 1; while (e < M.items.length && M.nodes.get(M.items[e].id).lv > n.lv) e++; if (at > 0) M.items.splice(at, e - at); OPS.renum(M); return; }
    const near = new Map(); edgesOf(M).forEach(i => { if (i.a === id) near.set(i.b, M.par.get(i.b)); if (i.b === id) near.set(i.a, M.par.get(i.a)); }); for (let x = edgesOf(M).length - 1; x >= 0; x--) { const i = edgesOf(M)[x]; if (i.a === id || i.b === id) OPS.delEdge(M, x); }
    const e = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), hit = new RegExp('^(class|click|cssClass)\\s+"?' + e + '"?\\s|^(Note|note)\\s.*\\b' + e + '\\b|^(de)?activate\\s+' + e + '$|^<<.*>>\\s*' + e + '$', 'u');
    M.items = M.items.filter(i => !(/^(node|style|click)$/.test(i.k) && i.id === id) && !(i.k === 'raw' && hit.test(i.s))); M.nodes.delete(id); M.par.delete(id); if (M.pos) delete M.pos[id]; if (M.grid) delete M.grid[id];
    near.forEach((g, x) => { if (M.nodes.has(x) && !x.startsWith('[*]') && !M.items.some(i => i.id === x || i.a === x || i.b === x)) OPS.put(M, { k: 'node', id: x }, g); });
  },
  delEdge(M, i) {
    const it = edgesOf(M)[i]; if (!it) return; const H = OPS.where(M), at = M.items.indexOf(it), g = H[at], keep = [it.a, it.b].filter((x, k, A) => A.indexOf(x) === k && M.nodes.has(x) && !x.startsWith('[*]') && !M.items.some((j, y) => j !== it && ((j.k === 'node' && j.id === x) || j.a === x || j.b === x) && (M.kind !== 'flow' || !g || M.par.get(x) !== g || H[y] === g)));
    OPS.renumber(M, () => M.items.splice(at, 1, ...keep.map(id => ({ k: 'node', id }))));
  },
  // muda a ordem das ligações sem perder as cores dadas por número (linkStyle)
  renumber(M, f) { const A = edgesOf(M); f(); const B = edgesOf(M), to = A.map(e => B.indexOf(e)); if (to.every((x, i) => x === i)) return; M.items = M.items.filter(r => { const m = r.k === 'raw' && r.s.match(/^linkStyle\s+([\d,\s]+?)\s+([^\d,\s].*)$/); if (!m) return true; const n = m[1].split(',').map(x => to[+x]).filter(x => x >= 0); r.s = 'linkStyle ' + n.join(',') + ' ' + m[2]; return n.length; }); },
  // ---- grupos
  where(M) { const st = []; return M.items.map(i => { if (i.k === 'end') { st.pop(); return st[st.length - 1]; } const g = st[st.length - 1]; if (i.k === 'sub') st.push(i.id); return g; }); },
  tail(M) { let e = M.items.length; while (e && (/^(style|click)$/.test(M.items[e - 1].k) || (M.kind === 'flow' && M.items[e - 1].k === 'raw' && /^(classDef|class|linkStyle)\b/.test(M.items[e - 1].s)))) e--; return e; },
  put(M, it, g) { const at = g ? M.items.findIndex(i => i.k === 'end' && i.id === g) : -1; M.items.splice(at >= 0 ? at : OPS.tail(M), 0, ...[].concat(it)); },
  inside(M, id, g) { for (let x = M.par.get(id); x; x = M.par.get(x)) if (x === g) return true; return false; },
  kids(M, g) { return [...M.par].filter(([, p]) => p === g).map(([k]) => k); },
  into(M, id, g) { // leva um objeto ou um grupo para dentro de g (ou para fora de todos)
    if ((M.par.get(id) || null) === (g || null) || id === g || (g && OPS.inside(M, g, id))) return;
    OPS.renumber(M, () => {
      let cut = null; if (M.groups.has(id)) { const a = M.items.findIndex(i => i.k === 'sub' && i.id === id), b = M.items.findIndex(i => i.k === 'end' && i.id === id); cut = M.items.splice(a, b - a + 1); }
const all = new Set([id, ...[...M.par.keys()].filter(k => OPS.inside(M, k, id))]), stay = h => h === g || (g && OPS.inside(M, g, h)), H = OPS.where(M), out = [], next = [];
      M.items.forEach((i, x) => { const h = H[x], hit = i.k === 'edge' ? all.has(i.a) || all.has(i.b) : i.k === 'node' && i.id === id; if (!h || !hit || stay(h)) { next.push(i); return; } if (i.k === 'edge') { out.push(i); [i.a, i.b].forEach(o => { if (!all.has(o) && M.par.get(o) === h && M.nodes.has(o)) next.push({ k: 'node', id: o }); }); } });
      M.items = next; if (cut) OPS.put(M, cut, g); else if (g || !out.length) OPS.put(M, { k: 'node', id }, g); out.forEach(i => OPS.put(M, i)); if (g) M.par.set(id, g); else M.par.delete(id);
    });
  },
  group(M, ids, title) { // cria um grupo em volta dos objetos
    ids = ids.filter(x => !ids.some(y => y !== x && M.groups.has(y) && OPS.inside(M, x, y))); let n = 1; while (M.groups.has(diz('grupo') + n) || M.nodes.has(diz('grupo') + n)) n++; const id = diz('grupo') + n, P = ids.map(x => M.par.get(x) || null), up = P.length && P.every(p => p === P[0]) ? P[0] : null;
    M.groups.set(id, { id, title: title || diz('Grupo {0}', n) }); OPS.put(M, [{ k: 'sub', id }, { k: 'end', id }], up); if (up) M.par.set(id, up); ids.forEach(x => OPS.into(M, x, id)); if (M.grid) OPS.regrid(M, id, ids); return id;
  },
  ungroup(M, id) { // desfaz o grupo e deixa o conteúdo onde está
    for (let x = edgesOf(M).length - 1; x >= 0; x--) { const i = edgesOf(M)[x]; if (i.a === id || i.b === id) OPS.delEdge(M, x); }
    const up = M.par.get(id); OPS.kids(M, id).forEach(k => { if (up) M.par.set(k, up); else M.par.delete(k); if (M.grid) delete M.grid[k]; }); M.par.delete(id); M.groups.delete(id); M.items = M.items.filter(i => !(/^(sub|end|style|click)$/.test(i.k) && i.id === id)); if (M.grid) { delete M.grid[id]; } if (M.pos) delete M.pos[id];
  },
  delGroup(M, id) { OPS.kids(M, id).forEach(k => { if (M.groups.has(k)) OPS.delGroup(M, k); else OPS.del(M, k); }); OPS.ungroup(M, id); },
  gdir(M, id, d) { M.groups.get(id).dir = d || undefined; },
  prop(o, k, v) { o.px = { ...o.px }; if (v == null) delete o.px[k]; else o.px[k] = v; },
  // ---- ligações: animação, curva, cor
  edgeProp(M, i, set) { const e = edgesOf(M)[i]; if (!e.eid) { const used = new Set([...M.nodes.keys(), ...M.groups.keys(), ...edgesOf(M).map(x => x.eid)]); let n = 1; while (used.has('e' + n)) n++; e.eid = 'e' + n; } Object.entries(set).forEach(([k, v]) => OPS.prop(e, k, v)); if (!has(e.px) && !M.items.some(r => r.k === 'raw' && new RegExp('^class\\s.*\\b' + e.eid + '\\b').test(r.s))) delete e.eid; },
  edgeColor(M, i, c) { if (c === undefined) { const r = M.items.filter(r => r.k === 'raw' && /^linkStyle\s+\d/.test(r.s) && r.s.match(/^linkStyle\s+([\d,\s]+)/)[1].split(',').some(x => +x === i)).pop(); return r ? (r.s.match(/stroke:\s*(#\w+)/) || [])[1] : null; }
    M.items = M.items.filter(r => { const m = r.k === 'raw' && r.s.match(/^linkStyle\s+([\d,\s]+?)\s+([^\d,\s].*)$/); if (!m) return true; const n = m[1].split(',').map(Number); if (!n.includes(i)) return true; const o = n.filter(x => x !== i); r.s = 'linkStyle ' + o.join(',') + ' ' + m[2]; return o.length; }); if (c) M.items.push({ k: 'raw', s: 'linkStyle ' + i + ' stroke:' + c }); },
  link2(M, id, v) { M.items = M.items.filter(i => !(i.k === 'click' && i.id === id)); if (v && (v.url || v.tip)) M.items.push({ k: 'click', id, url: v.url || '', tip: v.tip || '', target: v.url && v.blank ? '_blank' : '', fn: v.url ? undefined : 'callback' }); },
  // ---- grade: linhas e colunas que o próprio Mermaid entende
  regrid(M, g, ids) { // guarda o grupo novo na casa do primeiro objeto e arruma os de dentro
    const G = M.grid, L = ids.filter(i => G[i]); if (!L.length) return; const r = Math.min(...L.map(i => G[i].r)), c = Math.min(...L.map(i => G[i].c)); G[g] = { r, c }; OPS.pack(M, L);
  },
  pack(M, L) { const G = M.grid; ['r', 'c'].forEach(k => { const u = [...new Set(L.map(i => G[i][k]))].sort((a, b) => a - b); L.forEach(i => { G[i][k] = u.indexOf(G[i][k]) + 1; }); }); },
  mates(M, id) { const p = M.par.get(id) || null; return [...M.nodes.keys(), ...M.groups.keys()].filter(k => k !== id && (M.par.get(k) || null) === p && M.grid[k]); },
  cell(M, id, at) { // põe o objeto na linha/coluna; meio passo abre uma linha ou coluna nova
    const G = M.grid, L = OPS.mates(M, id), old = G[id]; ['r', 'c'].forEach(k => { const v = at[k]; if (v % 1) { const n = Math.ceil(v); L.forEach(i => { if (G[i][k] >= n) G[i][k]++; }); at = { ...at, [k]: n }; } }); const on = L.find(i => G[i].r === at.r && G[i].c === at.c); if (on && old) G[on] = { ...old }; G[id] = { r: at.r, c: at.c }; if (old || L.length) OPS.pack(M, [...L, id]);
  },
  toGrid(M, C) { // lê o desenho atual e transforma em linhas e colunas, grupo por grupo
    M.pos = null; M.grid = {}; const all = [...M.nodes.keys(), ...M.groups.keys()].filter(k => C[k]), by = {}; all.forEach(k => { (by[M.par.get(k) || ''] = by[M.par.get(k) || ''] || []).push(k); });
    Object.values(by).forEach(L => { const cut = (p, z) => { const S = [...L].sort((a, b) => C[a][p] - C[b][p]), r = {}; let n = 0, last = null; S.forEach(k => { if (last == null || C[k][p] - last > Math.max(18, z * .4)) { n++; last = C[k][p]; } r[k] = n; }); return r; }, med = q => { const s = L.map(k => C[k][q]).sort((a, b) => a - b); return s[s.length >> 1]; }, R = cut('y', med('h')), K = cut('x', med('w')), used = new Set(); L.sort((a, b) => R[a] - R[b] || C[a].x - C[b].x).forEach(k => { let c = K[k]; while (used.has(R[k] + ',' + c)) c++; used.add(R[k] + ',' + c); M.grid[k] = { r: R[k], c }; }); });
  },
  text(M, id, t) {
    if (M.groups.has(id)) { if (t.trim()) M.groups.get(id).title = t.trim(); return id; } const n = M.nodes.get(id); if (!n) return id; t = t.trim(); if (!t) return id; n.def = 1;
    if (M.kind === 'seq') OPS.declare(M); if (['class', 'er', 'state'].includes(M.kind)) {
      if (!M.items.some(i => i.k === 'node' && i.id === id)) M.items.splice(M.items[0] && /^direction/.test(M.items[0].s || '') ? 1 : 0, 0, { k: 'node', id });
      const nid = t.replace(/\n/g, ' '); if (/^[A-Za-z_]\w*$/.test(nid) && !M.nodes.has(nid) && !/^(class|state|end|note|direction|style)$/i.test(nid)) {
        const N = new Map(); M.nodes.forEach((v, k) => N.set(k === id ? nid : k, k === id ? { ...v, id: nid, text: nid, lab: 0 } : v)); M.nodes = N; M.items.forEach(i => { if (i.id === id) i.id = nid; if (i.a === id) i.a = nid; if (i.b === id) i.b = nid; }); [M.pos, M.grid].forEach(P => { if (P && P[id]) { P[nid] = P[id]; delete P[id]; } }); return nid;
      }
      if (nid === id) { n.text = id; n.lab = 0; return id; } n.text = nid; n.lab = 1; return id;
    }
    n.text = t; return id;
  },
  shape(M, id, s) { const n = M.nodes.get(id); if (!n) return; n.shape = s; n.def = 1; if (M.kind === 'flow') { n.at = SH[s] ? 0 : 1; if (n.px) ['icon', 'img', 'form', 'pos', 'w', 'h', 'constraint'].forEach(k => delete n.px[k]); } if (M.kind === 'seq') OPS.declare(M); if (M.kind === 'state') { if (s === 'state' && !n.text) n.text = id; if (!M.items.some(i => i.k === 'node' && i.id === id)) M.items.unshift({ k: 'node', id }); } },
  color(M, id, c) { M.items = M.items.filter(i => !(i.k === 'style' && i.id === id)); if (c) M.items.push({ k: 'style', id, s: 'fill:' + c[0] + ',stroke:' + c[1] + ',color:#1d1d1f' }); },
  flip(M, i) { const e = edgesOf(M)[i]; [e.a, e.b] = [e.b, e.a]; if (M.kind === 'state') { if (e.a === '[*]e') e.a = '[*]s'; if (e.b === '[*]s') e.b = '[*]e'; [['[*]s', 'start'], ['[*]e', 'end']].forEach(([id, shape]) => { if (e.a === id || e.b === id) M.nodes.set(id, { id, text: '', shape }); }); } if (e.c1 || e.c2) [e.c1, e.c2] = [e.c2, e.c1]; },
  shift(M, i, d) { const E = edgesOf(M), a = E[i], b = E[i + d]; if (!b) return i; const x = M.items.indexOf(a), y = M.items.indexOf(b); M.items[x] = b; M.items[y] = a; return i + d; },
  dir(M) { if (M.kind === 'flow') { const m = M.head.match(/^(flowchart|graph)((?:-\w+)?)\s*(\w*)/); M.head = m[1] + m[2] + ' ' + (/^(LR|RL)$/.test(m[3]) ? 'TD' : 'LR'); return; } const i = M.items.find(i => i.k === 'raw' && /^direction\b/.test(i.s)); if (i) i.s = 'direction ' + (/LR|RL/.test(i.s) ? 'TB' : 'LR'); else M.items.unshift({ k: 'raw', s: 'direction LR' }); },
  isLR(M) { if (M.kind === 'flow') return /\b(LR|RL)\b/.test(M.head); const i = M.items.find(i => i.k === 'raw' && /^direction\b/.test(i.s)); return !!i && /LR|RL/.test(i.s); }
};
/* ---- trocar o tipo sem perder o conteúdo ---- */
function graphOf(src) {
  const k = kindOf(src), M = parseM(src), L = src.split('\n').slice(1).map(l => l.trim()).filter(Boolean); let N = [], E = [];
  if (READ[k]) {
    const at = id => M.nodes.has(id) ? id : [...(M.subs.get(id) || [])][0]; // ligação com um grupo vira ligação com o primeiro objeto dele
    N = [...M.nodes.values()].filter(n => !n.id.startsWith('[*]')).map(n => ({ id: n.id, text: n.text || n.id, shape: n.shape })); E = edgesOf(M).filter(e => !e.a.startsWith('[*]') && !e.b.startsWith('[*]')).map(e => ({ a: at(e.a), b: at(e.b), label: e.label })).filter(e => e.a && e.b);
    if (k === 'mind') { const st = []; N = []; M.items.forEach(i => { const n = M.nodes.get(i.id); N.push({ id: n.id, text: n.text }); st[n.lv] = n.id; if (n.lv) E.push({ a: st[n.lv - 1], b: n.id, label: '' }); }); }
  } else { const T = k === 'pie' ? L.map(l => (l.match(/^"([^"]+)"\s*:/) || [])[1]) : k === 'gantt' ? L.map(l => /^(section|title|dateFormat|axisFormat|excludes|todayMarker|tickInterval|%%)/.test(l) ? null : (l.match(/^([^:]+?)\s*:/) || [])[1]) : k === 'time' ? L.flatMap(l => /^(title|section)/.test(l) ? [] : l.split(':').slice(1).map(x => x.trim())) : []; N = T.filter(Boolean).map((t, i) => ({ id: 'n' + i, text: t })); if (k !== 'pie') N.slice(1).forEach((n, i) => E.push({ a: N[i].id, b: n.id, label: '' })); }
  return { N, E };
}
function convert(src, to) {
  const { N, E } = graphOf(src); if (!N.length) return KD(to).tpl;
  const W = t => { const s = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, ' ').trim().split(' ').map(x => x[0] ? x[0].toUpperCase() + x.slice(1) : '').join(''); return /^[A-Za-z]/.test(s) ? s.slice(0, 28) : 'Item' + s; }, clean = t => t.replace(/[\n:;"]/g, ' ').trim();
  if (READ[to] && to !== 'mind') {
    const M = parseM({ flow: 'flowchart LR', seq: 'sequenceDiagram', state: 'stateDiagram-v2\n  direction LR', class: 'classDiagram', er: 'erDiagram' }[to]), ids = {};
    N.forEach((n, i) => { let id = to === 'flow' ? OPS.newId(M) : to === 'er' ? W(n.text).toUpperCase() : W(n.text), k = 1; const b = id; while (M.nodes.has(id)) id = b + ++k; ids[n.id] = id; const tx = to === 'flow' ? n.text : clean(n.text);
      M.nodes.set(id, { id, text: tx, shape: to === 'flow' ? (FORMS[n.shape] ? n.shape : n.shape === 'choice' ? 'diamond' : 'round') : { state: 'state', class: 'class', er: 'entity', seq: 'participant' }[to], mem: [], def: 1, at: to === 'flow' && FORMS[n.shape] && !SH[n.shape] ? 1 : 0, lab: (to === 'class' || to === 'er') && tx !== id ? 1 : 0 }); M.items.push({ k: 'node', id }); });
    if (to === 'state') { const f = N.find(n => !E.some(e => e.b === n.id)) || N[0]; M.items.push({ k: 'edge', a: '[*]s', b: ids[f.id], label: '' }); }
    E.forEach(e => { const i = OPS.link(M, ids[e.a], ids[e.b]), it = edgesOf(M)[i]; if (it) it.label = to === 'flow' ? e.label : clean(e.label || (to === 'er' ? diz('tem') : to === 'seq' ? diz('Mensagem') : '')); }); return genM(M);
  }
  if (to === 'mind') { const out = ['mindmap'], seen = new Set(), root = N.find(n => !E.some(e => e.b === n.id)) || N[0], T = t => clean(t).replace(/[()[\]{}]/g, ' ').trim() || diz('Ideia'), go = (n, d) => { if (seen.has(n.id)) return; seen.add(n.id); out.push('  '.repeat(d + 1) + (d ? T(n.text) : 'root((' + T(n.text) + '))')); E.filter(e => e.a === n.id).forEach(e => go(N.find(x => x.id === e.b), d + 1)); }; go(root, 0); N.forEach(n => { if (!seen.has(n.id)) go(n, 1); }); return out.join('\n'); }
  if (to === 'pie') return ['pie showData', ...N.map(n => '  "' + clean(n.text) + '" : 10')].join('\n');
  if (to === 'time') return ['timeline', ...N.map((n, i) => '  ' + diz('Etapa') + ' ' + (i + 1) + ' : ' + clean(n.text))].join('\n');
  const d = new Date(), z = x => String(x).padStart(2, '0'); return ['gantt', '  dateFormat YYYY-MM-DD', '  axisFormat ' + diz('%d/%m'), '  section ' + diz('Etapas'), ...N.map((n, i) => '  ' + clean(n.text).replace(/[,#]/g, ' ') + ' :t' + i + ', ' + (i ? 'after t' + (i - 1) : d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate())) + ', 3d')].join('\n');
}
