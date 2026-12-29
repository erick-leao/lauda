// O menu "Documento ou Pasta" que se abre do + de uma pasta da lista.
import { defineStore } from 'pinia'
import { computed, reactive, ref } from 'vue'
import { useAppStore } from '@/stores/app.store'
import { clamp } from '@/utils/text'

const WIDTH = 210
const HEIGHT = 118

export const useNewItemMenuStore = defineStore('new-item-menu', () => {
  const app = useAppStore()
  /** a pasta que recebe o item; vazio é a que está aberta */
  const folder = ref('')
  const position = reactive({ x: 0, y: 0 })
  const isOpen = computed(() => app.popover === 'new-item')
  const isOpenFor = (path: string) => isOpen.value && folder.value === path

  /** abre embaixo do botão, ou em cima dele se não couber */
  function toggle(button: Element, inFolder: string) {
    if (isOpenFor(inFolder)) {
      app.popover = null
      return
    }
    const page = button.closest('.app')!.getBoundingClientRect()
    const rect = button.getBoundingClientRect()
    const below = rect.bottom - page.top + 6
    folder.value = inFolder
    position.x = clamp(rect.left - page.left - 8, 8, page.width - WIDTH - 8)
    position.y = below + HEIGHT > page.height ? rect.top - page.top - HEIGHT - 6 : below
    app.popover = 'new-item'
  }

  return { folder, position, isOpen, isOpenFor, toggle }
})
