// O menu "Documento ou Pasta" que se abre do + de uma pasta da lista.
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useAppStore } from '@/stores/app.store'
import { anchorOf, placeBeside } from '../services/popover-place'

const WIDTH = 210
const HEIGHT = 118

export const useNewItemMenuStore = defineStore('new-item-menu', () => {
  const app = useAppStore()
  /** a pasta que recebe o item; vazio é a que está aberta */
  const folder = ref('')
  const position = ref({ x: 0, y: 0 })
  const isOpen = computed(() => app.popover === 'new-item')
  const isOpenFor = (path: string) => isOpen.value && folder.value === path

  function toggle(button: Element, inFolder: string) {
    if (isOpenFor(inFolder)) {
      app.popover = null
      return
    }
    folder.value = inFolder
    position.value = placeBeside(anchorOf(button), WIDTH, HEIGHT)
    app.popover = 'new-item'
  }

  return { folder, position, isOpen, isOpenFor, toggle }
})
