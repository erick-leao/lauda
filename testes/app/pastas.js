// O nome da pasta abre a página dela: index.md ou o arquivo com o nome da pasta, dentro ou ao lado.
const fs = require('fs'), os = require('os'), path = require('path');
const D = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'lauda-'))), grava = (p, m) => { fs.mkdirSync(path.dirname(path.join(D, p)), { recursive: true }); fs.writeFileSync(path.join(D, p), m); };
grava('index.md', '# Docs\n\n[ind](indicadores/) e [[dora-metrics]]\n'); grava('glossary.md', '# Glossary\n');
grava('indicadores/index.md', '# Página dos indicadores\n\n[Voltar](../index.md)\n'); grava('indicadores/dora-metrics/index.md', '# Dora\n'); grava('indicadores/selo/selo.md', '# Selo\n'); grava('indicadores/selo/regras.md', '# Regras\n');
grava('governanca/headcount.md', '# Headcount\n'); grava('governanca/headcount/teste.md', '# Teste\n'); grava('governanca/headcount/index.md', '# Sobra\n'); grava('governanca/raci.md', '# Raci\n');
module.exports = () => require('./driver.js')('pastas', async t => {
  const { ex, w, click, type, key, foto, ok } = t;
  const lista = () => ex(() => __app.rows().filter(r => r.row).map(r => '  '.repeat(r.lv) + r.name + (r.chev ? '/' : '') + (r.on ? '*' : ''))), cur = () => ex(() => __app.path());
  // grava meio segundo depois, e o disco de uma máquina ocupada pode demorar bem mais que isso
  const gravou = async p => { const f = path.join(D, p); for (let i = 0; i < 80 && !fs.existsSync(f); i++) await w(100); return fs.existsSync(f) && fs.readFileSync(f, 'utf8'); };
  const nome = async (n, q = '.nm') => { await ex((n, q) => { document.querySelectorAll('[data-alvo]').forEach(e => e.removeAttribute('data-alvo')); [...document.querySelectorAll('nav .rw')].find(r => r.querySelector('.nm').textContent === n).querySelector(q).dataset.alvo = 1; }, n, q); await click('[data-alvo]'); await w(250); };
  await ex(d => { __app.setState({ side: true }); __app.abrir(d); }, D); await w(800); let L = await lista();
  ok('some da lista o que é página da pasta', L.join('|') === 'glossary|index*|governanca/|  headcount/|    index|    teste|  raci|indicadores/|  dora-metrics|  selo/|    regras', L);
  await foto('1'); await nome('indicadores'); L = await lista();
  ok('nome da pasta abre o index', await cur() === 'indicadores/index.md' && L.includes('indicadores/*'), [await cur(), L]);
  const T = await ex(() => { const v = __app.renderVals(); return [v.title, v.crumb]; }); ok('o título é o nome da pasta', T.join('|') === 'indicadores|', T); await foto('2');
  await nome('selo'); ok('arquivo com o nome da pasta', await cur() === 'indicadores/selo/selo.md', await cur());
  await nome('dora-metrics'); ok('pasta só com a página', await cur() === 'indicadores/dora-metrics/index.md', await cur());
  await nome('indicadores', '.ch'); L = await lista(); ok('a seta só recolhe', await cur() === 'indicadores/dora-metrics/index.md' && !L.some(x => /selo/.test(x)), L);
  await nome('governanca'); L = await lista(); ok('pasta sem página só recolhe', await cur() === 'indicadores/dora-metrics/index.md' && !L.some(x => /raci/.test(x)), L); await nome('governanca');
  await nome('headcount'); ok('arquivo ao lado da pasta', await cur() === 'governanca/headcount.md', await cur());
  await nome('index'); await w(200); await click('.doc a'); await w(300); ok('link para a pasta', await cur() === 'indicadores/index.md', await cur());
  await ex(() => { __app.making('doc', 'indicadores/dora-metrics'); }); await w(200); await type('Metas'); await key('Enter'); await w(900); L = await lista();
  ok('criar dentro de pasta que só tinha a página', await gravou('indicadores/dora-metrics/Metas.md') && L.includes('  dora-metrics/') && L.includes('    Metas*'), L);
  await ex(() => { __app.making('doc', 'governanca'); }); await w(200); await type('index'); await key('Enter'); await w(900); L = await lista();
  ok('criar o index dá página à pasta', /^# governanca\n/.test(await gravou('governanca/index.md')) && L.includes('governanca/*'), L); await foto('3');
});
if (require.main === module) module.exports().then(r => process.exit(r ? 1 : 0));
