import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useEditorStore } from '@/modules/editor'
import { useAppStore } from '@/stores/app.store'

export const useOutlineStore = defineStore('outline', () => {
  const app = useAppStore()
  const editor = useEditorStore()
  /** null: a pessoa ainda não escolheu, vale o que cabe ao lado do texto */
  const choice = ref<boolean | null>(null)
  const fits = computed(() => app.hasRoomForOutline && editor.mode !== 'split')
  const isOpen = computed(() => app.isWide && (choice.value ?? fits.value))

  function toggle() {
    choice.value = !isOpen.value
  }

  return { choice, isOpen, toggle }
})
