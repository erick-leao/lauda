<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import AppIcon from '@/components/shared/AppIcon.vue'
import { t } from '@/config/i18n'
import { useDiagramParts } from '../composables/useDiagramEditor'
import { useNodeLink } from '../composables/useNodeLink'
import { ACTION_ICONS } from '../services/icons'
import PanelFrame from './PanelFrame.vue'
import PrimaryButton from './PrimaryButton.vue'
import ShapeIcon from './ShapeIcon.vue'

const { state, creation, actions, focusEditor } = useDiagramParts()
const { detail } = actions
/** no C4 o Mermaid só guarda o endereço */
const isC4 = creation.kind.value === 'c4'
const { tip, url, isInNewWindow, hasLink, isTyping, suggestions, choose, save, remove } = useNodeLink()

function cancel() {
  state.panel.value = null
  focusEditor()
}

const first = useTemplateRef('first')
onMounted(() => first.value!.focus({ preventScroll: true }))

const title = isC4 ? t('Link') : t('Dica e link')
const offersDetail = isC4 && !!detail.value && !url.value
const size = { width: 324, height: isC4 && !offersDetail ? 212 : 296 }

const FIELD =
  'mt-1.25 box-border h-9.5 w-full rounded-[10px] border border-solid border-line bg-page px-3 py-0 font-sans text-[14px] font-normal text-ink placeholder:text-sub focus:outline-2 focus:-outline-offset-1 focus:outline-act'
</script>

<template>
  <PanelFrame :title="title" :size="size">
    <div class="box-border flex w-77 flex-col gap-1.5 px-1.5 pb-1.5" @keydown.stop @keydown.esc="cancel">
      <button
        v-if="offersDetail"
        class="flex items-center gap-3 rounded-[11px] bg-fill px-3 py-2.5 text-left"
        @click="actions.createDetail"
      >
        <ShapeIcon :path="ACTION_ICONS.inside" :width="26" :height="22" :stroke="1.6" class="flex-none text-act" />
        <span class="flex min-w-0 flex-col">
          <span class="font-semibold text-ink">{{ t('Criar diagrama de detalhe') }}</span>
          <span class="text-[13px]/[1.35] text-sub">{{ t('“{0}”, no fim deste documento', detail!.title) }}</span>
        </span>
      </button>
      <label v-if="!isC4" class="pl-0.5 text-[13px] font-[550]">
        {{ t('Dica ao passar o mouse') }}
        <input
          ref="first"
          v-model="tip"
          :class="FIELD"
          :placeholder="t('Explique em uma frase')"
          @keydown.enter.prevent="save"
        />
      </label>
      <label class="mt-1.5 pl-0.5 text-[13px] font-[550]">
        {{ t('Abrir ao clicar') }}
        <input
          :ref="isC4 ? 'first' : undefined"
          v-model="url"
          :class="FIELD"
          :placeholder="isC4 ? t('Diagrama, documento ou endereço') : t('Endereço ou documento da pasta')"
          spellcheck="false"
          @focus="isTyping = true"
          @input="isTyping = true"
          @keydown.enter.prevent="save"
        />
      </label>
      <div class="flex flex-col">
        <button
          v-for="document in suggestions"
          :key="document.url"
          class="flex min-h-8.5 items-baseline gap-2 rounded-lg px-2.5 py-1 text-left"
          @click="choose(document)"
        >
          <span class="one-line font-[550]">{{ document.name }}</span>
          <span class="one-line text-[12.5px] text-sub">{{ document.detail }}</span>
        </button>
      </div>
      <p v-if="isC4" class="mx-0.5 mt-0.5 mb-1 text-[13px]/[1.42] text-sub">
        {{ t('Este link abre só no Lauda: no C4, o GitHub e outros leitores o ignoram.') }}
      </p>
      <button
        v-else
        class="flex h-9 items-center gap-2.5 rounded-[9px] px-2.5 text-left text-[13.5px] font-medium"
        :class="{ on: isInNewWindow }"
        role="switch"
        :aria-checked="isInNewWindow"
        @click="isInNewWindow = !isInNewWindow"
      >
        <AppIcon path="M8 4H4v12h12v-4M11.5 3.5h5v5M16 4l-6.5 6.5" :size="18" :stroke="1.6" />
        <span>{{ t('Abrir em outra janela') }}</span>
      </button>
      <div class="mt-1 flex gap-1.5">
        <PrimaryButton class="h-9 flex-1" @click="save">{{ t('Aplicar') }}</PrimaryButton>
        <button v-if="hasLink" class="h-9 rounded-[9px] px-3.5 font-semibold text-danger" @click="remove">
          {{ t('Remover') }}
        </button>
      </div>
    </div>
  </PanelFrame>
</template>
