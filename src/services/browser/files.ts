// A janela de escolher arquivo e a de baixar, do jeito que o navegador deixa.

/** precisa ser chamado direto do clique; null se a pessoa desistir */
export function pickFile(accept: string): Promise<File | null> {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = accept
  return new Promise((resolve) => {
    input.onchange = () => resolve(input.files?.[0] ?? null)
    input.oncancel = () => resolve(null)
    input.click()
  })
}

export function downloadFile(name: string, content: Blob) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(content)
  link.download = name
  link.click()
  // o navegador ainda lê o endereço depois do clique
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}
