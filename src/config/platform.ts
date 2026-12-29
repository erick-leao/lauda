import { isDesktop } from '@/services/native/client'

/** a versão que se abre no navegador, servida por um endereço: não há programa nem pastas do computador */
export const isBrowser = !isDesktop

// No Mac os atalhos usam ⌘ e as setas do histórico são outras.
export const isMac = /^Mac/.test(navigator.platform)

export const hasModifier = (e: KeyboardEvent | MouseEvent) => e.metaKey || (!isMac && e.ctrlKey)

export const shortcutLabel = (key: string) => (isMac ? '⌘' + key : 'Ctrl ' + key)

export const redoShortcutLabel = isMac ? '⇧⌘Z' : 'Ctrl Y'
