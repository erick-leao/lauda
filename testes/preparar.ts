// Antes de cada arquivo de teste do vitest: o app em português, como o texto está escrito no código.
// Os testes que rodam no Node, sem página, não têm localStorage.
globalThis.localStorage?.setItem('lauda', JSON.stringify({ idioma: 'pt' }))
