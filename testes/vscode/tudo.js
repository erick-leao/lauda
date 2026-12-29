// Usa a extensão num VS Code de verdade: npm run montar:vscode && npm run pacote:vscode && npm run teste:vscode
// Só uma parte: npm run teste:vscode -- escrever
const partes = process.argv.slice(2).length ? process.argv.slice(2) : ['escrever', 'arquivos', 'idioma'];
process.exitCode = 1; // se o Node sair antes do fim, o teste não conta como certo
(async () => {
  let ruins = 0;
  for (const parte of partes) { console.log(parte); ruins += await require('./' + parte)(); }
  console.log(ruins ? `${ruins} falharam` : 'extensão do VS Code: tudo certo'); process.exit(ruins ? 1 : 0);
})();
