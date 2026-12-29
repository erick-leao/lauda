// Todo texto do app precisa existir em cada idioma, com os mesmos espaços {0}, {1}…
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '../..'), { usados, IDIOMAS } = require('../../ferramentas/montar.js');
const le = p => fs.readFileSync(path.join(RAIZ, p), 'utf8'), STR = "'((?:[^'\\\\]|\\\\.)*)'", limpa = s => new Function("return '" + s + "'")();
const textos = new Set(usados);
for (const f of fs.readdirSync(path.join(RAIZ, 'interface/js'))) {
  const s = le('interface/js/' + f);
  for (const m of s.matchAll(new RegExp('\\bdiz\\(' + STR, 'g'))) textos.add(limpa(m[1]));
  for (const m of s.matchAll(new RegExp('\\bconta\\([^\']*' + STR + ', ' + STR, 'g'))) { textos.add(limpa(m[1])); textos.add(limpa(m[2])); }
}
for (const m of le('src-tauri/src/mac.rs').matchAll(/\bt\("([^"]+)"\)/g)) textos.add(m[1]);
for (const m of (le('src-tauri/src/main.rs') + le('src-tauri/src/arquivos.rs').split('#[cfg(test)]')[0]).matchAll(/(?:Err\(|ok_or\(|\|\| )"([^"]+)"/g)) if (!/^(existe|mudou)$/.test(m[1])) textos.add(m[1]);
module.exports = textos;
const vagas = s => (s.match(/\{\d\}/g) || []).sort().join();

for (const [id, d] of Object.entries(IDIOMAS)) test('idioma ' + id, () => {
  const tem = Object.keys(d).filter(k => !k.startsWith('_'));
  assert.ok(d._nome && d._local, 'faltam _nome e _local');
  assert.deepStrictEqual([...textos].filter(k => !(k in d)), [], 'sem tradução');
  assert.deepStrictEqual(tem.filter(k => !textos.has(k)), [], 'não aparecem mais no app');
  assert.deepStrictEqual(tem.filter(k => vagas(k) !== vagas(d[k]) || !d[k].trim()), [], 'espaços {0} diferentes');
});
