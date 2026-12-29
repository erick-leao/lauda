// O que aparece no canto de um bloco de código: copiar e trocar a linguagem.
import { shallowRef } from 'vue'
import { highlightCode } from '@/modules/markdown'
import { useAppStore } from '@/stores/app.store'
import { copyText } from '../services/clipboard'
import type { EditorSurface } from './useEditorSurface'
import type { VisualDocument } from './useVisualDocument'

interface Corner {
  /** medidos a partir da direita e do topo da coluna do texto */
  right: number
  top: number
}

interface HoveredBlock extends Corner {
  element: HTMLElement
  /** o cabeçalho YAML do documento também é um bloco, mas não tem linguagem */
  hasLanguage: boolean
  isCopied: boolean
}

interface LanguageMenu extends Corner {
  element: HTMLElement
  language: string
}

export type CodeBlockTools = ReturnType<typeof useCodeBlockTools>

export function useCodeBlockTools({ page }: EditorSurface, content: () => VisualDocument) {
  const app = useAppStore()
  const hovered = shallowRef<HoveredBlock | null>(null)
  const menu = shallowRef<LanguageMenu | null>(null)

  function cornerOf(element: HTMLElement) {
    const pageRect = page.value!.getBoundingClientRect()
    const rect = element.getBoundingClientRect()
    return { right: pageRect.right - rect.right + 9, top: rect.top - pageRect.top }
  }

  function onMouseMove(e: MouseEvent) {
    const target = e.target as Element
    if (target.closest('.tc,.cpy,.pop') || e.buttons) return
    const element = target.closest<HTMLElement>('.doc pre')
    if (element === (hovered.value?.element ?? null)) return
    if (!element) {
      hide()
      return
    }
    const { right, top } = cornerOf(element)
    hovered.value = { element, right, top: top + 9, hasLanguage: !element.dataset.fm, isCopied: false }
  }

  function hide() {
    hovered.value = null
  }

  async function copy() {
    const block = hovered.value
    const text = block?.element.textContent!.replace(/\n$/, '')
    if (!text) return
    await copyText(text)
    if (hovered.value === block) hovered.value = { ...block!, isCopied: true }
  }

  function toggleMenu() {
    const element = hovered.value?.element
    if (!element) return
    const { right, top } = cornerOf(element)
    menu.value = {
      element,
      right: Math.max(8, right),
      top: top + 42,
      language: element.dataset.lang || '',
    }
    app.togglePopover('language')
  }

  function setLanguage(element: HTMLElement, id: string, name: string) {
    app.popover = null
    if (!element.isConnected) return
    const copy = element.cloneNode(true) as HTMLElement
    copy.querySelectorAll('br').forEach((br) => br.replaceWith('\n'))
    const code = copy.textContent!.replace(/\n$/, '')
    if (id) Object.assign(element.dataset, { lang: id, n: name })
    else {
      delete element.dataset.lang
      delete element.dataset.n
    }
    element.querySelector('code')!.innerHTML = highlightCode(code, id) + '\n'
    content().readBack({ isStep: true })
  }

  function chooseLanguage(id: string, name: string) {
    if (menu.value) setLanguage(menu.value.element, id, name)
  }

  return { hovered, menu, onMouseMove, hide, copy, toggleMenu, setLanguage, chooseLanguage }
}
