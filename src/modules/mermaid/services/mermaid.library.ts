import type { Mermaid } from 'mermaid'

/** o próprio Mermaid não carregou; o diagrama pode estar certo */
export class MermaidUnavailableError extends Error {}

let loading: Promise<Mermaid> | null = null

/** o Mermaid é grande: só carrega quando o primeiro diagrama aparece */
export function loadMermaid(): Promise<Mermaid> {
  loading ??= import('mermaid')
    .then((module) => module.default)
    .catch((error) => {
      loading = null
      throw new MermaidUnavailableError(String(error))
    })
  return loading
}
