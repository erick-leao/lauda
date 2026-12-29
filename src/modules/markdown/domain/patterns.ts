export const HEADING = /^(#{1,6})\s+(.*)$/
export const RULE = /^ {0,3}((-\s*){3,}|(\*\s*){3,}|(_\s*){3,})$/
export const PAGE_BREAK =
  /^\s*(<div\s+style="\s*(page-)?break-after:\s*(always|page);?\s*"\s*>\s*<\/div>|<!--\s*(pagebreak|page-break|quebra de página)\s*-->|\\(newpage|pagebreak))\s*$/i
export const FOOTNOTE = /^\[\^([^\]\s]+)\]:\s?(.*)$/
export const LIST_ITEM = /^(\s*)([-*+]|\d+\.)\s+(.*)$/
export const TABLE_SEPARATOR = /^\|[\s:|-]*-[\s:|-]*$/
export const IMAGE = /^!\[([^\]]*)\]\(([^)\s]+)\)\s*$/
export const CALLOUT = /^>\s*\[!(\w+)\]\s*$/

/** a quebra de página que o Lauda escreve; as outras formas são lidas e mantidas */
export const PAGE_BREAK_MARKDOWN = '<div style="page-break-after: always"></div>'
