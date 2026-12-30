<script setup lang="ts">
// As configurações, no meio da tela: os menus de um lado e, do outro, o conteúdo do menu aberto.
// Uma escolha nova é uma linha na parte dela; um assunto novo, um item em SECTIONS.
import { onBeforeUnmount, onMounted, shallowRef, useTemplateRef, type Component } from 'vue'
import AppIcon from '@/components/shared/AppIcon.vue'
import IconButton from '@/components/shared/IconButton.vue'
import { t } from '@/config/i18n'
import type { IconName } from '@/config/icons'
import { isVsCode } from '@/config/platform'
import { useAppStore } from '@/stores/app.store'
import AppearanceSection from '../components/AppearanceSection.vue'
import DiagramSection from '../components/DiagramSection.vue'
import GeneralSection from '../components/GeneralSection.vue'
import MascotSection from '../components/MascotSection.vue'

interface Section {
  name: string
  icon: IconName
  content: Component
}

const general: Section = { name: t('Geral'), icon: 'settings', content: GeneralSection }
const mascot: Section = { name: t('Laudinho'), icon: 'mascot', content: MascotSection }
const SECTIONS: Section[] = [
  // no VS Code o idioma fica nas configurações dele
  ...(isVsCode ? [] : [general]),
  { name: t('Aparência'), icon: 'appearance', content: AppearanceSection },
  { name: t('Diagramas'), icon: 'diagram', content: DiagramSection },
  // na extensão ele ainda não aparece
  ...(isVsCode ? [] : [mascot]),
]

const app = useAppStore()
const section = shallowRef(SECTIONS[0])
const dialog = useTemplateRef('dialog')

/** quem estava com o teclado o recebe de volta ao fechar, com o cursor no lugar: o WebKit o levaria ao começo do texto */
const before = document.activeElement
const selection = getSelection()
const caret = selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : null
onMounted(() => dialog.value!.querySelector<HTMLElement>('nav button')!.focus())
onBeforeUnmount(() => {
  if (!(before instanceof HTMLElement) || !before.isConnected) return
  before.focus({ preventScroll: true })
  if (!caret || !before.isContentEditable || !before.contains(caret.startContainer)) return
  selection!.removeAllRanges()
  selection!.addRange(caret)
})

/** o Tab dá a volta aqui dentro, sem passar para o que está atrás; no Mac, sozinho, ele pularia os botões */
function moveFocus(e: KeyboardEvent) {
  const stops = [...dialog.value!.querySelectorAll<HTMLElement>('button, select')]
  const at = stops.indexOf(document.activeElement as HTMLElement)
  const next = e.shiftKey ? Math.max(at, 0) - 1 : at + 1
  stops[(next + stops.length) % stops.length].focus()
}
</script>

<template>
  <div class="absolute inset-0 z-30 box-border flex items-center justify-center px-4 py-15">
    <button
      class="absolute inset-0 bg-[#00000052] hover:bg-[#00000052]"
      tabindex="-1"
      :aria-label="t('Fechar configurações')"
      @click="app.isSettingsOpen = false"
    />
    <div
      ref="dialog"
      class="ajustes relative flex h-120 max-h-full w-180 max-w-full overflow-hidden rounded-2xl bg-page shadow-pop outline-none max-[640px]:flex-col"
      role="dialog"
      aria-modal="true"
      tabindex="-1"
      :aria-label="t('Configurações')"
      @keydown.tab.prevent="moveFocus"
    >
      <nav
        class="box-border flex w-50 flex-none flex-col gap-0.5 bg-side p-3 max-[640px]:w-full max-[640px]:flex-row max-[640px]:pr-13"
        :aria-label="t('Configurações')"
      >
        <h2 class="m-0 px-2.5 pt-1.5 pb-3 text-[15px]/[1.4] font-semibold max-[640px]:hidden">
          {{ t('Configurações') }}
        </h2>
        <button
          v-for="item in SECTIONS"
          :key="item.name"
          class="flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-left font-medium max-[640px]:min-w-0 max-[640px]:flex-auto max-[640px]:justify-center max-[640px]:px-1.5 max-[640px]:text-[13px]"
          :class="{ on: item === section }"
          :aria-current="item === section || undefined"
          @click="section = item"
        >
          <AppIcon :name="item.icon" :size="18" class="flex-none max-[640px]:hidden" />
          <span class="one-line">{{ item.name }}</span>
        </button>
      </nav>
      <div class="min-h-0 min-w-0 flex-1 overflow-y-auto px-7 pt-4 pb-6 max-[640px]:px-5">
        <h3 class="mt-0 mb-2 pr-9 text-[20px]/[1.4] font-semibold">{{ section.name }}</h3>
        <div class="flex flex-col divide-y divide-line">
          <component :is="section.content" />
        </div>
      </div>
      <IconButton
        class="absolute top-3 right-3 text-sub"
        :label="t('Fechar configurações')"
        :title="t('Fechar')"
        @click="app.isSettingsOpen = false"
      >
        <AppIcon path="M5 5l10 10M15 5L5 15" :size="18" />
      </IconButton>
    </div>
  </div>
</template>
