// O tema é o do VS Code: ele diz qual é numa classe do <body> e a troca quando a pessoa muda.
import type { Theme } from '@/types/reading.types'

export const currentTheme = (): Theme =>
  document.body.matches('.vscode-dark, .vscode-high-contrast:not(.vscode-high-contrast-light)') ? 'dark' : 'light'

export function onThemeChange(handler: (theme: Theme) => void) {
  const observer = new MutationObserver(() => handler(currentTheme()))
  observer.observe(document.body, { attributes: true, attributeFilter: ['class'] })
}
