// Comentários do HTML (<!-- assim -->): ficam no arquivo e só aparecem no modo Código.

/** o comentário no HTML do modo Visual: um elemento escondido, com o texto, já escapado, em data-src */
export const hiddenComment = (tag: 'div' | 'span', source: string) =>
  `<${tag} class="cm" contenteditable="false" data-src="${source}"></${tag}>`

/** um comentário, ou um código, onde "<!--" é só texto */
const COMMENT_OR_CODE = /^```[\s\S]*?(?:^```|(?![\s\S]))|`[^`\n]+`|<!--[\s\S]*?-->/gm

/** tira o texto dos comentários e mantém o número das linhas */
export const withoutComments = (markdown: string) =>
  markdown.replace(COMMENT_OR_CODE, (found) => (found.startsWith('<!--') ? found.replace(/[^\n]+/g, '') : found))

/** junta à linha as seguintes, até fechar o comentário que ela abriu */
export function joinCommentLines(lines: string[]): string[] {
  const joined: string[] = []
  for (const line of lines) {
    const last = joined.length - 1
    const isOpen = last >= 0 && joined[last].lastIndexOf('<!--') > joined[last].lastIndexOf('-->')
    if (isOpen) joined[last] += '\n' + line
    else joined.push(line)
  }
  return joined
}
