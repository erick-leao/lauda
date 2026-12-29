// O que o Lauda lembra entre uma vez e outra. Fica num registro só, "lauda", com chaves curtas que já estão
// gravadas nos computadores de quem usa; por isso os nomes daqui não mudam.
import type { PageWidth, ReadingLook, ReadingStyle, Theme } from '@/types/reading.types'

export interface StoredRecent {
  /** caminho no computador */
  c: string
  k: 'dir' | 'doc'
  /** nome */
  n: string
  /** onde fica; numa pasta, quantos documentos tem */
  s: string | number
}

interface Stored {
  idioma?: string
  theme?: Theme
  look?: { st: ReadingStyle; size: number; w: PageWidth }
  rec?: StoredRecent[]
  /** o que reabrir depois que a troca de idioma recarrega a página */
  volta?: { raiz: string; doc: string }
}

const KEY = 'lauda'

function readAll(): Stored {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}')
  } catch {
    return {}
  }
}

function get<K extends keyof Stored>(key: K): Stored[K] {
  return readAll()[key]
}

function set<K extends keyof Stored>(key: K, value: Stored[K]) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [key]: value }))
  } catch {
    // sem espaço ou sem permissão: o app segue, só não lembra
  }
}

export const preferences = {
  get,
  set,
  getLook(): ReadingLook | undefined {
    const look = get('look')
    return look && { style: look.st, size: look.size, width: look.w }
  },
  setLook(look: ReadingLook) {
    set('look', { st: look.style, size: look.size, w: look.width })
  },
}
