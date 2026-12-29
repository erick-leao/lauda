export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    // sem permissão para a área de transferência: o jeito antigo
    const field = document.createElement('textarea')
    field.value = text
    field.style.cssText = 'position:fixed;opacity:0'
    document.body.append(field)
    field.select()
    document.execCommand('copy')
    field.remove()
  }
}
