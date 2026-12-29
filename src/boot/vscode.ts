// O que a página precisa acertar por estar dentro do VS Code.
import { hasModifier } from '@/config/platform'

document.documentElement.classList.add('vscode')

// o VS Code põe a aparência dele em citações, códigos e links; a do documento é a do Lauda
document.getElementById('_defaultStyles')?.remove()

/** o que o Lauda já tratou não chega ao VS Code: Ctrl+B é negrito, e não a barra lateral dele */
const stopHandled = (e: Event) => {
  if (e.defaultPrevented) e.stopPropagation()
}
document.addEventListener('keydown', (e) => {
  stopHandled(e)
  // num campo de texto, desfazer é do campo, e não do documento
  const isField = /^(INPUT|TEXTAREA)$/.test((e.target as Element).nodeName)
  if (isField && hasModifier(e) && /^[zy]$/i.test(e.key)) e.stopPropagation()
})
document.addEventListener('click', stopHandled)
