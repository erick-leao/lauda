// Arrastar um item da lista para dentro de outro. Com o mouse ou a caneta; com o dedo, o gesto é o de rolar a lista.
import { computed, onScopeDispose, reactive, ref, shallowRef, watch, type Ref } from 'vue'
import { useWindowEvent } from '@/composables/useWindowEvent'
import { useAppStore } from '@/stores/app.store'
import { swallow } from '@/utils/dom'
import type { FileRow } from '../services/file-tree'
import { canMoveTo } from '../services/moves'
import { useDocumentsStore } from '../stores/documents.store'

/** menos que isto ainda é um clique */
const THRESHOLD = 5
/** parado em cima de uma pasta recolhida, ela se abre */
const OPEN_DELAY = 650
/** perto da borda a lista rola sozinha */
const EDGE = 30
const SCROLL_STEP = 7

export function useRowDrag(list: Ref<HTMLElement | null>, onDrop: (row: FileRow, folder: string) => void) {
  const app = useAppStore()
  const documents = useDocumentsStore()

  const pressed = shallowRef<{ row: FileRow; x: number; y: number } | null>(null)
  const dragged = shallowRef<FileRow | null>(null)
  const pointer = reactive({ x: 0, y: 0 })
  /** a pasta embaixo do ponteiro; vazio é a que está aberta, null é lugar nenhum */
  const hovered = ref<string | null>(null)
  /** a mesma pasta, se o item pode ir para ela */
  const target = computed(() =>
    dragged.value && hovered.value !== null && canMoveTo(dragged.value, hovered.value) ? hovered.value : null,
  )

  function onPointerDown(row: FileRow, e: PointerEvent) {
    if (e.button !== 0 || e.pointerType === 'touch') return
    pressed.value = { row, x: e.clientX, y: e.clientY }
  }

  function updateHovered() {
    const under = document.elementFromPoint(pointer.x, pointer.y)
    const place = under?.closest<HTMLElement>('[data-folder]')
    if (place) hovered.value = place.dataset.folder!
    else if (!under || !list.value?.contains(under)) hovered.value = null
    else {
      // o espaço depois da última linha é a pasta aberta; o vão entre duas linhas não muda nada
      const last = list.value.lastElementChild
      if (last && pointer.y > last.getBoundingClientRect().bottom) hovered.value = ''
    }
  }

  function finish() {
    pressed.value = null
    dragged.value = null
    hovered.value = null
  }

  useWindowEvent('pointermove', (e) => {
    if (!pressed.value) return
    // o botão foi solto fora da janela
    if (!e.buttons) return finish()
    const { row, x, y } = pressed.value
    if (!dragged.value) {
      if (Math.hypot(e.clientX - x, e.clientY - y) < THRESHOLD) return
      app.popover = null
      dragged.value = row
    }
    Object.assign(pointer, { x: e.clientX, y: e.clientY })
    updateHovered()
  })

  useWindowEvent('pointerup', () => {
    const [row, folder] = [dragged.value, target.value]
    finish()
    if (!row) return
    // o clique que vem depois de soltar não abre o documento
    window.addEventListener('click', swallow, { capture: true, once: true })
    setTimeout(() => window.removeEventListener('click', swallow, { capture: true }))
    if (folder !== null) onDrop(row, folder)
  })
  useWindowEvent('pointercancel', finish)
  useWindowEvent('blur', finish)
  useWindowEvent(
    'keydown',
    (e) => {
      if (!dragged.value) return
      swallow(e)
      if (e.key === 'Escape') finish()
    },
    { capture: true },
  )

  let timer: ReturnType<typeof setTimeout> | undefined
  watch(hovered, (folder) => {
    clearTimeout(timer)
    if (folder && documents.closedFolders[folder])
      timer = setTimeout(() => {
        documents.toggleFolder(folder)
      }, OPEN_DELAY)
  })

  let frame = 0
  function scrollNearEdges() {
    const element = list.value
    if (!dragged.value || !element) return
    const { left, right, top, bottom } = element.getBoundingClientRect()
    if (pointer.x >= left && pointer.x <= right) {
      if (pointer.y < top + EDGE) element.scrollTop -= SCROLL_STEP
      else if (pointer.y > bottom - EDGE) element.scrollTop += SCROLL_STEP
      updateHovered()
    }
    frame = requestAnimationFrame(scrollNearEdges)
  }
  watch(dragged, (row) => {
    cancelAnimationFrame(frame)
    if (row) frame = requestAnimationFrame(scrollNearEdges)
  })
  onScopeDispose(() => {
    clearTimeout(timer)
    cancelAnimationFrame(frame)
  })

  return { dragged, pointer, target, onPointerDown }
}
