// O KaTeX só é carregado quando aparece a primeira fórmula.
type Katex = typeof import('katex').default

let library: Promise<Katex> | null = null

function loadKatex() {
  library ??= import('katex').then((module) => module.default)
  library.catch(() => {
    library = null
  })
  return library
}

/** o desenho da fórmula; falha se ela não está completa */
export async function renderFormula(source: string, isBlock: boolean) {
  const katex = await loadKatex()
  return katex.renderToString(source, {
    displayMode: isBlock,
    output: 'mathml',
    throwOnError: true,
    strict: 'ignore',
    trust: false,
  })
}
