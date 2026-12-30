// Os endereços escritos no código de um diagrama: o que abre ao clicar num objeto e a imagem dentro dele.
import { rewriteC4Links } from './c4'
import { kindOf } from './kinds'

/** click A "Notas.md", click A href "Notas.md" e link A "Notas.md" */
const CLICK = /((?:^|;)[ \t]*(?:click|link)[ \t]+[^\s"]+[ \t]+(?:href[ \t]+)?")([^"\n]*)(")/gm
/** @{ img: "foto.png" } */
const IMAGE = /(\bimg\s*:\s*")([^"\n]+)(")/g

/** os endereços que se abrem ao clicar nos objetos */
export function diagramLinksOf(source: string): string[] {
  if (kindOf(source) !== 'c4') return [...source.matchAll(CLICK)].map(([, , url]) => url)
  const urls: string[] = []
  rewriteC4Links(source, (url) => {
    urls.push(url)
    return url
  })
  return urls
}

/** troca cada endereço pelo que `update` devolve; o resto do código fica igual */
export function rewriteDiagramLinks(source: string, update: (url: string) => string) {
  if (kindOf(source) === 'c4') return rewriteC4Links(source, update)
  const replace = (_: string, before: string, url: string, after: string) => before + update(url) + after
  return source.replace(CLICK, replace).replace(IMAGE, replace)
}
