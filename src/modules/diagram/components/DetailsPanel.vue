<script setup lang="ts">
import { onMounted, ref, useTemplateRef } from 'vue'
import { t } from '@/config/i18n'
import { useDetails } from '../composables/useDetails'
import { useDiagramParts } from '../composables/useDiagramEditor'
import PanelFrame from './PanelFrame.vue'
import PrimaryButton from './PrimaryButton.vue'

const { state, focusEditor } = useDiagramParts()
const { fields, save } = useDetails()

function cancel() {
  state.panel.value = null
  focusEditor()
}

const first = useTemplateRef('first')
onMounted(() => {
  first.value![0].focus({ preventScroll: true })
  first.value![0].select()
})

/** Shift e Enter quebra a linha */
function onEnter(e: KeyboardEvent) {
  if (e.shiftKey) return
  e.preventDefault()
  save()
}

const size = ref({ width: 324, height: 92 + fields.length * 66 })
const FIELD =
  'mt-1.25 box-border w-full resize-none rounded-[10px] border border-solid border-line bg-page px-3 py-2 font-sans text-[14px]/[1.45] font-normal text-ink placeholder:text-sub focus:outline-2 focus:-outline-offset-1 focus:outline-act'
</script>

<template>
  <PanelFrame :title="t('Conteúdo')" :size="size">
    <div class="box-border flex w-77 flex-col gap-2.5 px-1.5 pb-1.5" @keydown.stop @keydown.esc="cancel">
      <label v-for="field in fields" :key="field.name" class="pl-0.5 text-[13px] font-[550]">
        {{ field.name }}
        <textarea
          ref="first"
          v-model="field.value"
          :class="FIELD"
          :placeholder="field.hint"
          :rows="field.rows"
          spellcheck="false"
          @keydown.enter="onEnter"
        />
      </label>
      <PrimaryButton class="mt-1 h-9 w-full" @click="save">{{ t('Aplicar') }}</PrimaryButton>
    </div>
  </PanelFrame>
</template>
