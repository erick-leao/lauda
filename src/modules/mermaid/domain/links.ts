// Os endereços escritos no código de um diagrama: o que abre ao clicar num objeto e a imagem dentro dele.

/** click A "Notas.md", click A href "Notas.md" e link A "Notas.md" */
const CLICK = /((?:^|;)[ \t]*(?:click|link)[ \t]+[^\s"]+[ \t]+(?:href[ \t]+)?")([^"\n]*)(")/gm
/** @{ img: "foto.png" } */
const IMAGE = /(\bimg\s*:\s*")([^"\n]+)(")/g

/** troca cada endereço pelo que `update` devolve; o resto do código fica igual */
export function rewriteDiagramLinks(source: string, update: (url: string) => string) {
  const replace = (_: string, before: string, url: string, after: string) => before + update(url) + after
  return source.replace(CLICK, replace).replace(IMAGE, replace)
}
