<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import { t } from '@/config/i18n'
import { useEditorParts } from '../composables/useEditor'
import ToolbarPopover from './ToolbarPopover.vue'

const { images } = useEditorParts()
const url = ref('')
const picker = useTemplateRef('picker')

function onPick() {
  images.addFiles(picker.value!.files!)
}
</script>

<template>
  <ToolbarPopover tool="image" :label="t('Inserir imagem')" class="w-80">
    <div class="pb-2.5 text-[14px] font-semibold">{{ t('Inserir imagem') }}</div>
    <button
      class="h-9.5 w-full rounded-[9px] bg-accent font-semibold text-white hover:bg-accent"
      @click="picker!.click()"
    >
      {{ t('Escolher do computador') }}
    </button>
    <input
      ref="picker"
      class="hidden"
      type="file"
      accept="image/*"
      multiple
      :aria-label="t('Arquivo de imagem')"
      tabindex="-1"
      @change="onPick"
    />
    <div class="mt-2 flex gap-1.5">
      <input
        v-model="url"
        class="q box-border h-9.5 min-w-0 flex-1 rounded-[9px] border-0 bg-fill px-3 text-ink [font:inherit]"
        :aria-label="t('Endereço da imagem')"
        :placeholder="t('ou cole um endereço')"
        @keydown.enter.prevent="images.addFromUrl(url.trim())"
      />
      <button class="h-9.5 rounded-[9px] px-3 font-semibold text-act" @click="images.addFromUrl(url.trim())">
        {{ t('Inserir') }}
      </button>
    </div>
    <p class="mt-2.5 mb-0 text-[13px] text-sub">{{ t('Também dá para arrastar ou colar a imagem no texto.') }}</p>
  </ToolbarPopover>
</template>
