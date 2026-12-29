// No VS Code cada entrega vira um passo do desfazer. A primeira letra depois de salvar vai sozinha, para o arquivo já
// ficar marcado; o resto da frase vai depois. Para quem desfaz, as duas são uma coisa só, e o meio delas não é parada.
const MAX_REMEMBERED = 40

export function createTypingSteps(pause: number) {
  /** textos que ficaram no meio de uma frase */
  const middles = new Set<string>()
  let first: { content: string; at: number } | null = null

  return {
    /** a primeira letra foi entregue sozinha */
    onFirst(content: string) {
      first = { content, at: Date.now() }
    },
    /** a pessoa escreveu mais: se foi em seguida, a entrega da primeira letra ficou no meio */
    onTyping() {
      if (first && Date.now() - first.at < pause) {
        middles.add(first.content)
        if (middles.size > MAX_REMEMBERED) middles.delete(middles.values().next().value!)
      }
      first = null
    },
    /** o que foi salvo é uma parada, mesmo com a frase continuando depois */
    onSaved() {
      first = null
    },
    isMiddle: (content: string) => middles.has(content),
  }
}
