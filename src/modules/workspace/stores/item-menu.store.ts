// O menu de um item da lista: renomear, mover e apagar. "Mover para…" e "Apagar" continuam no mesmo painel.
import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { useAppStore } from '@/stores/app.store'
import type { FileRow } from '../services/file-tree'
import { anchorOf, placeBeside, type Anchor } from '../services/popover-place'

export type ItemMenuStep = 'actions' | 'move' | 'remove'

/** a largura e a maior altura do painel em cada passo */
const SIZES: Record<ItemMenuStep, [number, number]> = { actions: [232, 176], move: [288, 372], remove: [304, 200] }

export const useItemMenuStore = defineStore('item-menu', () => {
  const app = useAppStore()
  const row = shallowRef<FileRow | null>(null)
  const step = ref<ItemMenuStep>('actions')
  const anchor = shallowRef<Anchor>({ left: 0, top: 0, bottom: 0 })
  const isOpen = computed(() => app.popover === 'item')
  const isOpenFor = ({ type, path }: FileRow) => isOpen.value && row.value?.type === type && row.value.path === path

  const width = computed(() => SIZES[step.value][0])
  const maxHeight = computed(() => SIZES[step.value][1])
  const position = computed(() => placeBeside(anchor.value, width.value, maxHeight.value))

  function openAt(item: FileRow, place: Anchor, first: ItemMenuStep = 'actions') {
    row.value = item
    anchor.value = place
    step.value = first
    app.popover = 'item'
  }

  function toggle(button: Element, item: FileRow) {
    if (isOpenFor(item)) app.popover = null
    else openAt(item, anchorOf(button))
  }

  return { row, step, isOpen, isOpenFor, width, maxHeight, position, openAt, toggle }
})
