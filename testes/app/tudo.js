(async () => { let r = 0; for (const f of ['edicao', 'arquivos', ...(process.platform === 'darwin' ? ['mac'] : [])]) r += await require('./' + f + '.js')(); process.exit(r ? 1 : 0); })();
