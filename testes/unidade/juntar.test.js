const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { junta } = new Function(fs.readFileSync(path.join(__dirname, '../../interface/js/juntar.js'), 'utf8') + ';return { junta };')();

test('só o trecho editado muda', () => {
  const casos = [
    ['* a', '- a', '- a', '* a'],
    ['# T\n\n* a\n* b\n\nfim', '# T\n\n- a\n- b\n\nfim', '# T\n\n- a\n- b\n\nfim!', '# T\n\n* a\n* b\n\nfim!'],
    ['# T\n\n* a\n* b\n\nfim', '# T\n\n- a\n- b\n\nfim', '# T\n\n- a\n- bc\n\nfim', '# T\n\n- a\n- bc\n\nfim'],
    ['t\n\n* a\n', 't\n\n- a\n', 'novo\n\nt\n\n- a\n', 'novo\n\nt\n\n* a\n'],
    ['a\n\n* x\n\nb', 'a\n\n- x\n\nb', 'a\n\nb', 'a\n\nb'],
    ['um\ndois\n\n__n__', 'um dois\n\n**n**', 'um dois\n\n**n** z', 'um\ndois\n\n**n** z'],
  ];
  for (const [a, n, b, quer] of casos) assert.strictEqual(junta(a, n, b), quer);
});

test('casos sorteados: nada do que foi escrito se perde', () => {
  let s = 7; const R = n => (s = (s * 1103515245 + 12345) & 0x7fffffff) % n, conta = (L, x) => L.filter(y => y === x).length;
  const mexe = (L, t) => { L = [...L]; for (let k = R(4); k >= 0; k--) { const i = R(L.length + 1), q = R(3); if (q === 0) L.splice(i, 0, t + R(99)); else if (q === 1) L.splice(i, 1); else if (i < L.length) L[i] = t + R(99); } return L; };
  for (let c = 0; c < 20000; c++) {
    const N = Array.from({ length: 3 + R(12) }, () => R(4) ? 'l' + R(30) : ''), n = N.join('\n'), a = mexe(N, 'a').join('\n'), B = mexe(N, 'b'), b = B.join('\n');
    assert.strictEqual(junta(a, n, n), a); assert.strictEqual(junta(n, n, b), b);
    const r = junta(a, n, b).split('\n'); for (const x of new Set(B.filter(y => y[0] === 'b'))) assert.ok(conta(r, x) >= conta(B, x), JSON.stringify([a, n, b, r]));
  }
});
