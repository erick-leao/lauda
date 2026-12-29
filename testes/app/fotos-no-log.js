// Escreve as fotos no log do GitHub, para ver sem baixar o pacote. Só nos ramos testes-* e quando alguém roda à mão.
const fs = require('fs'), path = require('path'), D = process.env.FOTOS || path.join(__dirname, 'fotos');
for (const f of fs.existsSync(D) ? fs.readdirSync(D) : []) {
  console.log('::group::' + f); console.log('@@ ' + f);
  for (const l of fs.readFileSync(path.join(D, f)).toString('base64').match(/.{1,8000}/g) || []) console.log('@= ' + l);
  console.log('@.'); console.log('::endgroup::');
}
