import { t } from '@/config/i18n'
import { escapeHtml } from '@/utils/text'
import { RULE, TABLE_SEPARATOR } from './patterns'

const LANGUAGE_NAMES: Record<string, string> = {
  js: 'JavaScript',
  javascript: 'JavaScript',
  jsx: 'JSX',
  ts: 'TypeScript',
  typescript: 'TypeScript',
  py: 'Python',
  python: 'Python',
  sh: t('Terminal'),
  bash: t('Terminal'),
  html: 'HTML',
  css: 'CSS',
  json: 'JSON',
  yaml: 'YAML',
  yml: 'YAML',
  sql: 'SQL',
  java: 'Java',
  cs: 'C#',
  csharp: 'C#',
  go: 'Go',
  rust: 'Rust',
  php: 'PHP',
  xml: 'XML',
  md: 'Markdown',
  markdown: 'Markdown',
}

export const languageNameOf = (language: string) => LANGUAGE_NAMES[language.toLowerCase()] || language

const KEYWORD =
  /^(?:const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|class|extends|import|from|export|default|async|await|try|catch|finally|throw|typeof|instanceof|in|of|this|null|undefined|true|false|def|elif|lambda|pass|raise|with|as|is|not|and|or|None|True|False|self|public|private|protected|static|void|int|string|bool|boolean|float|double|struct|enum|interface|type|fn|mut|pub|use|match|impl|SELECT|FROM|WHERE|JOIN|ON|INSERT|INTO|VALUES|UPDATE|SET|DELETE|ORDER|GROUP|BY|LIMIT|AND|OR|NOT|echo|then|fi|done|sudo)$/

// comentário, texto entre aspas, número, palavra (e se vem um parêntese depois dela)
const TOKEN =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|(?:^|(?<=\s))#[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b\d[\w.]*)|([\p{L}_$][\p{L}\p{N}_$]*)(?=(\s*\()?)|[\s\S]/gmu

const NOT_CODE = /^(text|txt|plain|md|markdown)$/i
/** nestas linguagens "#" não começa um comentário */
const HASH_IS_NOT_COMMENT = /^(css|js|ts|json|html|xml|svg)$/i

const mark = (name: string, html: string) => `<span class="${name}">${html}</span>`

/** as cores de um bloco de código */
export function highlightCode(code: string, language: string): string {
  if (!language || NOT_CODE.test(language)) return escapeHtml(code)
  return code.replace(TOKEN, (all, comment, string, number, word, isCall) => {
    if (comment && !(comment[0] === '#' && HASH_IS_NOT_COMMENT.test(language))) return mark('hc', escapeHtml(comment))
    if (string) return mark('hs', escapeHtml(string))
    if (number) return mark('hn', number)
    if (word && KEYWORD.test(word)) return mark('hk', word)
    if (word && isCall) return mark('hf', word)
    return escapeHtml(all)
  })
}

// etiqueta, nota ou fórmula; [[link]]; [texto](endereço); `código`; **negrito**; ~~riscado~~
const INLINE_MARKS =
  /(&lt;(?:!--.*?--|\/?[a-z](?:(?!&gt;).)*?)&gt;|\[\^[^\]]+\]:?|(?<![\p{L}\p{N}$])\${1,2}(?=\S)[^$]+\${1,2}(?![\p{L}\p{N}$]))|(\[\[[^\]]+\]\])|(\[[^\]]*\])(\([^)]+\))|(`[^`]+`)|(\*\*.+?\*\*)|(~~.+?~~)/gu

/** as cores do modo Código: uma linha do documento em cada .ln */
export function highlightMarkdown(markdown: string): string {
  let inFence = false
  const lines = markdown.split('\n').map((line) => {
    let html = escapeHtml(line)
    if (/^```/.test(line)) {
      inFence = !inFence
      html = `<i>${html}</i>`
    } else if (inFence) html = `<u>${html}</u>`
    else if (/^#{1,6}\s/.test(line)) html = html.replace(/^(#+)(.*)$/, '<i>$1</i><b>$2</b>')
    else if (TABLE_SEPARATOR.test(line) || RULE.test(line) || /^\$\$\s*$/.test(line)) html = `<i>${html}</i>`
    else {
      html = html
        .replace(INLINE_MARKS, (all, symbol, wiki, text, url, code, bold) => {
          if (symbol) return `<i>${all}</i>`
          if (wiki || code) return `<u>${all}</u>`
          if (text) return `<u>${text}</u><i>${url}</i>`
          return bold ? `<b>${bold}</b>` : `<i>${all}</i>`
        })
        .replace(/^(\s*(?:[-*+]|\d+\.)\s(?:\[[ xX]\])?|&gt;)/, '<i>$1</i>')
      if (line[0] === '|') html = html.replace(/\|/g, '<i>|</i>')
    }
    return `<div class="ln">${html}</div>`
  })
  return lines.join('')
}
