// O caminho de ida e volta: o que a pessoa não mudou volta igual, e o que o navegador bagunça não some.
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { mergeEdit } from './merge'
import { markdownToHtml } from './parse'
import { htmlToMarkdown } from './serialize'

const EXAMPLES = 'src/assets/example'
const examples = fs.readdirSync(EXAMPLES, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.md'))

function roundTrip(markdown: string) {
  const page = document.createElement('div')
  page.innerHTML = markdownToHtml(markdown)
  return htmlToMarkdown(page)
}

function fromHtml(html: string) {
  const page = document.createElement('div')
  page.innerHTML = html
  return htmlToMarkdown(page)
}

describe('ida e volta', () => {
  it.each(examples)('%s volta igual', (file) => {
    const original = fs.readFileSync(path.join(EXAMPLES, file), 'utf8').replace(/\r\n/g, '\n')
    const normalized = roundTrip(original)
    expect(mergeEdit(original, normalized, normalized)).toBe(original)
    // o texto que o editor escreve já é o jeito dele: passar de novo não muda mais nada
    expect(roundTrip(normalized)).toBe(normalized)
  })

  it.each([
    ['títulos', '# Um\n\n###### Seis\n'],
    ['estilos', 'Texto **negrito**, *itálico*, ~~riscado~~, `código` e <mark>destaque</mark>.\n'],
    ['links', '[texto](Outro.md) e [[Página]] e [[Página|nome]]\n'],
    ['listas dentro de listas', '- um\n  - dois\n    1. três\n- quatro\n'],
    ['tarefas', '- [ ] fazer\n- [x] feito\n'],
    ['tabela com alinhamento', '| a | b | c |\n| :--- | :---: | ---: |\n| 1 | 2 \\| 3 | 4 |\n'],
    ['citação e aviso', '> uma\n> outra\n\n> [!TIP]\n> dica\n'],
    ['código', '```js\nconst a = "<b>"\n```\n'],
    ['diagrama', '```mermaid\nflowchart LR\n  A --> B\n```\n'],
    ['fórmulas', 'A área é $\\pi r^2$.\n\n$$\nx = 1\n$$\n'],
    ['nota de rodapé', 'Texto[^1]\n\n[^1]: a nota\n'],
    ['seção recolhível', '<details open>\n<summary>Mais</summary>\n\n- item\n\n</details>\n'],
    ['imagem', '![Uma legenda](imagens/a.png)\n'],
    ['cabeçalho de configuração', '---\ntitle: x\n---\n\n# T\n'],
    ['quebra de página e linha', '---\n\n<div style="page-break-after: always"></div>\n\nfim\n'],
  ])('%s', (_, markdown) => {
    expect(roundTrip(markdown)).toBe(markdown)
  })
})

describe('comentários', () => {
  it.each([
    ['sozinho', 'a\n\n<!-- nota -->\n\nb\n'],
    ['de várias linhas', '<!--\n# não é título\n\n  recuo\n-->\n\nb\n'],
    ['no meio do texto', 'antes <!-- meio --> depois\n'],
    ['num item de lista', '- um <!-- x -->\n- dois\n'],
    ['com marcas dentro', '<!-- **a** & "b" <i> -->\n'],
  ])('%s: volta igual e não aparece', (_, markdown) => {
    const page = document.createElement('div')
    page.innerHTML = markdownToHtml(markdown)
    const comment = markdown.match(/<!--[\s\S]*?-->/)![0]
    expect(htmlToMarkdown(page)).toBe(markdown)
    expect(page.querySelector<HTMLElement>('.cm')!.dataset.src).toBe(comment)
    expect(page.textContent).not.toContain('--')
  })

  it('dentro de código é só texto', () => {
    const markdown = '`<!-- a -->`\n\n```html\n<!-- b -->\n```\n'
    expect(roundTrip(markdown)).toBe(markdown)
    expect(markdownToHtml(markdown)).not.toContain('class="cm"')
  })
})

describe('o que cada navegador deixa fora do lugar', () => {
  it.each([
    ['uma lista dentro de um span', '<p>a</p><span style="x"><ul><li>um</li></ul></span>', 'a\n\n- um\n'],
    ['um item dentro de outro', '<ul><li>um<li>dois</li></li></ul>', '- um\n- dois\n'],
    ['uma lista direto dentro da outra', '<ul><li>um</li><ul><li>sub</li></ul></ul>', '- um\n  - sub\n'],
    ['a lista de um item dentro de um span', '<ul><li>um<span><ol><li>a</li></ol></span></li></ul>', '- um\n  1. a\n'],
    ['uma lista na citação', '<blockquote>um<ul><li>dois</li></ul></blockquote>', '> um\n> \n> - dois\n'],
    ['texto solto entre blocos', 'solto<p>a</p>', 'solto\n\na\n'],
  ])('%s', (_, html, markdown) => {
    // o innerHTML conserta <li> dentro de <li>; aqui a página é montada como o navegador a deixa
    if (html.includes('<li>um<li>')) {
      const page = document.createElement('div')
      page.innerHTML = '<ul><li>um</li></ul>'
      const inner = document.createElement('li')
      inner.textContent = 'dois'
      page.querySelector('li')!.append(inner)
      expect(htmlToMarkdown(page)).toBe(markdown)
    } else expect(fromHtml(html)).toBe(markdown)
  })
})
