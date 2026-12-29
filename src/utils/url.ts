export function decodeUrl(url: string) {
  try {
    return decodeURIComponent(url)
  } catch {
    return url
  }
}

/** troca endereços que rodariam código, como javascript:, por "#" */
export const safeUrl = (url: string) => (/^(https?:|mailto:|#)/i.test(url) || !/^[^/?#]*:/.test(url) ? url : '#')

export const isExternal = (url: string) => /^(https?:|mailto:)/i.test(url)

/** parênteses fechariam o link do Markdown antes da hora */
export const escapeParens = (url: string) => url.replace(/[()]/g, (c) => (c === '(' ? '%28' : '%29'))

/** um endereço da internet, de e-mail ou de um arquivo da pasta */
export const isSafeUrl = (url: string) => /^(https?:|mailto:|[^:]*$)/i.test(url)
