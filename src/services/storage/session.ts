// O que esta aba do navegador lembra quando a página é recarregada. Outra aba não vê, e some quando ela fecha.

export interface OpenedNotebook {
  raiz: string
  doc: string
}

const KEY = 'lauda-aberto'

export const session = {
  getOpened(): OpenedNotebook | null {
    try {
      return JSON.parse(sessionStorage.getItem(KEY) || 'null')
    } catch {
      return null
    }
  },
  setOpened(opened: OpenedNotebook | null) {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(opened))
    } catch {
      // sem permissão: ao recarregar, a página começa na tela inicial
    }
  },
}
