<script setup lang="ts">
import { t } from '@/config/i18n'
import { useAppStore } from '@/stores/app.store'

const app = useAppStore()

function close() {
  app.notice = null
  app.question = null
}
function confirm() {
  const question = app.question!
  app.question = null
  question.onConfirm()
}
</script>

<template>
  <div
    class="glass pointer-events-auto absolute bottom-[58px] box-border flex max-w-full items-center gap-1.5 rounded-2xl py-1.5 pr-1.5 pl-4"
    role="status"
    data-seat="notice"
  >
    <span class="pr-2">{{ app.question?.text ?? app.notice }}</span>
    <button v-if="app.question" class="h-9 rounded-[9px] px-3 font-semibold text-act" @click="confirm">
      {{ app.question.confirm }}
    </button>
    <button class="h-9 rounded-[9px] px-3" @click="close">{{ t('Fechar') }}</button>
  </div>
</template>
