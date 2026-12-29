// No Mac os atalhos usam ⌘ e as setas do histórico são outras.
export const isMac = /^Mac/.test(navigator.platform)

export const hasModifier = (e: KeyboardEvent | MouseEvent) => e.metaKey || (!isMac && e.ctrlKey)

export const shortcutLabel = (key: string) => (isMac ? '⌘' + key : 'Ctrl ' + key)

export const redoShortcutLabel = isMac ? '⇧⌘Z' : 'Ctrl Y'
