// Uma imagem que não abre derrubaria o desenho inteiro: troca por um quadro neutro.
const BLANK =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="90" viewBox="0 0 120 90"><rect x="1" y="1" width="118" height="88" rx="10" fill="#8881" stroke="#8886" stroke-width="2"/><path d="M22 68l24-28 17 19 10-11 25 20z" fill="#8885"/><circle cx="80" cy="30" r="8" fill="#8885"/></svg>',
  )

const TIMEOUT = 4000

const opens = (url: string) =>
  new Promise<boolean>((resolve) => {
    const image = new Image()
    const timer = setTimeout(() => resolve(false), TIMEOUT)
    const finish = (ok: boolean) => {
      clearTimeout(timer)
      resolve(ok)
    }
    image.onload = () => finish(image.naturalWidth > 0)
    image.onerror = () => finish(false)
    image.src = url
  })

const IMAGE = /\bimg\s*:\s*"([^"]+)"/g

/** troca os endereços das imagens que são arquivos da pasta aberta */
export const resolveImages = (source: string, resolve: (url: string) => string | undefined) =>
  source.replace(IMAGE, (match, url) => match.replace(url, () => resolve(url) ?? url))

export async function replaceBrokenImages(source: string) {
  const urls = new Set([...source.matchAll(IMAGE)].map((match) => match[1]))
  for (const url of urls) if (!(await opens(url))) source = source.split(`"${url}"`).join(`"${BLANK}"`)
  return source
}
