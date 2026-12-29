<script setup lang="ts">
import { computed, useTemplateRef, watch } from 'vue'
import { t, tn } from '@/config/i18n'
import { isBrowser } from '@/config/platform'
import { useEditorStore } from '@/modules/editor'
import { countWords, minutesToRead } from '@/modules/markdown'
import { useDocumentsStore, useFolderStore } from '@/modules/workspace'
import { useAppStore } from '@/stores/app.store'
import { useDocumentLinks } from '../composables/useDocumentLinks'
import LinkList from './LinkList.vue'

/** a partir desta largura o sumário pode ser mais largo */
const ROOMY_FROM = 1280

const app = useAppStore()
const documents = useDocumentsStore()
const folder = useFolderStore()
const editor = useEditorStore()
const { outgoing, incoming } = useDocumentLinks()

/** "2.1 Preparo" vira o número e o texto, para as linhas seguintes não ficarem embaixo do número */
const headings = computed(() =>
  editor.headings.map(({ text, level }) => {
    const numbered = text.match(/^(\d+\.|\d+(?:\.\d+)+\.?)\s+(.+)$/)
    return { number: numbered?.[1], text: numbered?.[2] ?? text, indent: 10 + (level - 1) * 12 + 'px' }
  }),
)

const saveLabel = computed(() => {
  if (!folder.isOnDisk) return t('Exemplo: nada é salvo')
  const saved = isBrowser ? t('Salvo neste navegador') : t('Salvo no computador')
  return { saved, saving: t('Salvando…'), unsaved: t('Não salvo'), error: t('Não salvo') }[folder.saveState]
})
const stats = computed(() => {
  const words = countWords(documents.content)
  return [
    tn(words, '{0} palavra', '{0} palavras'),
    t('{0} min de leitura', minutesToRead(words)),
    saveLabel.value,
  ].join('\n')
})

// o título em que a pessoa está fica sempre à vista
const panel = useTemplateRef('panel')
watch(
  () => [documents.path, editor.currentHeading],
  () => {
    const element = panel.value
    const current = element?.querySelector('button.on')
    if (!element || !current) return
    const view = element.getBoundingClientRect()
    const rect = current.getBoundingClientRect()
    if (rect.top < view.top + 20) element.scrollTop += rect.top - view.top - 60
    else if (rect.bottom > view.bottom - 20) element.scrollTop += rect.bottom - view.bottom + 60
  },
  { flush: 'post' },
)
</script>

<template>
  <aside
    ref="panel"
    class="box-border flex flex-none flex-col gap-0.5 overflow-y-auto pt-10 pr-4 pb-5"
    :class="app.windowWidth >= ROOMY_FROM ? 'w-64' : 'w-54'"
    :aria-label="t('Sumário')"
  >
    <div class="flex-none px-2.5 pb-2 text-[13px] font-semibold text-sub">{{ t('Neste documento') }}</div>
    <button
      v-for="(heading, index) in headings"
      :key="index"
      class="box-border flex min-h-8 flex-none gap-1.5 rounded-[7px] py-1.75 pr-2.5 text-left text-[13px]/[18px]"
      :class="{ on: index === editor.currentHeading }"
      :style="{ paddingLeft: heading.indent }"
      @click="editor.goToHeading(index)"
    >
      <span v-if="heading.number" class="flex-none tabular-nums">{{ heading.number }}</span>
      <span class="min-w-0 wrap-anywhere">{{ heading.text }}</span>
    </button>
    <LinkList v-if="outgoing.length" :title="t('Links para')" :items="outgoing" />
    <LinkList v-if="incoming.length" :title="t('Citado em')" :items="incoming" />
    <div class="mt-auto flex-none px-2.5 pt-6 text-[13px]/[1.5] whitespace-pre-line text-sub">{{ stats }}</div>
  </aside>
</template>
