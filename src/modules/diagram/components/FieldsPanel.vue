<script setup lang="ts">
import { onMounted, ref, useTemplateRef } from 'vue'
import { t } from '@/config/i18n'
import { useDiagramParts } from '../composables/useDiagramEditor'
import PanelFrame from './PanelFrame.vue'
import PrimaryButton from './PrimaryButton.vue'

const { creation, actions } = useDiagramParts()
const isEntity = creation.kind.value === 'er'
const title = isEntity ? t('Campos') : t('Atributos e ações')
const help = isEntity
  ? t('Um por linha: tipo e nome. PK marca a chave, FK marca a ligação.')
  : t('Um por linha. Com parênteses vira ação, como salvar().')

const text = ref(actions.node.value?.members?.join('\n') ?? '')
const field = useTemplateRef('field')
onMounted(() => field.value!.focus())
</script>

<template>
  <PanelFrame :title="title" :size="{ width: 280, height: 300 }">
    <textarea
      ref="field"
      v-model="text"
      class="box-border block w-65 resize-y rounded-[10px] border border-solid border-line bg-page px-3 py-2.5 font-mono text-[13px]/[1.6] font-normal text-ink [font-variant-ligatures:none]"
      :aria-label="title"
      rows="6"
      spellcheck="false"
    />
    <p class="mx-1 mt-2 mb-2.5 max-w-62.5 text-[13px]/[1.4] text-sub">{{ help }}</p>
    <PrimaryButton class="h-9 w-full" @click="actions.setMembers(text)">{{ t('Aplicar') }}</PrimaryButton>
  </PanelFrame>
</template>
