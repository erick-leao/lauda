// A dica e o link de um objeto.
import { computed, ref } from 'vue'
import { isSafeUrl } from '@/utils/url'
import type { LinkTarget } from '../types/diagram-editor.types'
import { useDiagramParts } from './useDiagramEditor'

const SUGGESTIONS = 4

export function useNodeLink() {
  const { documents, actions } = useDiagramParts()
  const current = actions.click.value

  const tip = ref(current?.tip ?? '')
  const url = ref(current?.url ?? '')
  const isInNewWindow = ref(current?.target === '_blank')
  const hasLink = !!(current?.tip || current?.url)
  /** as sugestões só aparecem com o campo em uso */
  const isTyping = ref(false)

  const suggestions = computed(() => {
    if (!isTyping.value || /^[a-z]+:/i.test(url.value)) return []
    const query = url.value.toLowerCase().trim()
    return documents()
      .filter((document) => [document.name, document.url].some((text) => text.toLowerCase().includes(query)))
      .slice(0, SUGGESTIONS)
  })

  function choose(document: LinkTarget) {
    url.value = document.url
    isTyping.value = false
  }

  function save() {
    const address = url.value.trim().replace(/^www\./i, 'https://www.')
    actions.setLink({
      tip: tip.value.trim(),
      url: isSafeUrl(address) ? address : '',
      newTab: isInNewWindow.value,
    })
  }

  return {
    tip,
    url,
    isInNewWindow,
    hasLink,
    isTyping,
    suggestions,
    choose,
    save,
    remove: () => actions.setLink(null),
  }
}
