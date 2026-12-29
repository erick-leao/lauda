<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/shared/AppIcon.vue'
import { t } from '@/config/i18n'
import { CALLOUTS, type CalloutKind } from '@/modules/markdown'
import { useAppStore } from '@/stores/app.store'
import { useEditorParts } from '../composables/useEditor'
import { CALLOUT_COLORS, INSERT_OPTIONS, SMALL_HEADINGS, TEXT_OPTIONS } from '../services/more-options'
import { useEditorStore } from '../stores/editor.store'
import type { InlineTag } from '../types/editor.types'
import MoreButton from './MoreButton.vue'
import ToolbarPopover from './ToolbarPopover.vue'

/** abaixo desta largura as duas colunas ficam uma embaixo da outra */
const SIDE_BY_SIDE_FROM = 640

const app = useAppStore()
const editor = useEditorStore()
const { insertion, insertions } = useEditorParts()
const { insertOption } = insertions
const isNarrow = computed(() => app.windowWidth < SIDE_BY_SIDE_FROM)

/** o comentário só existe no código: no texto pronto ele não apareceria */
const insertOptions = computed(() =>
  INSERT_OPTIONS.filter(({ option }) => option !== 'comment' || insertion.isInSource.value),
)

const callouts = (Object.keys(CALLOUTS) as CalloutKind[]).map((kind) => ({ kind, ...CALLOUTS[kind] }))
const HEADING = 'px-2.5 pb-1.5 text-[14px] font-semibold'
</script>

<template>
  <ToolbarPopover tool="more" :label="t('Mais opções')">
    <div class="flex" :class="isNarrow ? 'max-h-[calc(100vh-210px)] flex-col gap-3.5 overflow-y-auto' : 'gap-4.5'">
      <div class="flex-none" :class="{ 'w-68': !isNarrow }">
        <div :class="HEADING">{{ t('Inserir') }}</div>
        <MoreButton
          v-for="item in insertOptions"
          :key="item.option"
          :title="item.tip"
          @click="insertOption(item.option)"
        >
          <AppIcon :path="item.icon" class="flex-none text-act" />
          <span class="flex-1 font-medium">{{ item.label }}</span>
          <span class="text-sub" :class="item.isCode ? 'font-mono text-[12.5px] font-medium' : 'text-[13px]'">
            {{ item.hint }}
          </span>
        </MoreButton>
      </div>
      <div class="box-border flex-none" :class="{ 'w-80.5 border-l border-line pl-4.5': !isNarrow }">
        <div class="px-2.5 text-[14px] font-semibold">{{ t('Avisos') }}</div>
        <p class="m-0 box-border w-0 min-w-full px-2.5 pt-0.5 pb-1.5 text-[13px]/[1.35] text-sub">
          {{ t('A caixa colorida só aparece no GitHub, GitLab e Obsidian. Nos outros, vira citação.') }}
        </p>
        <div class="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-0.5">
          <MoreButton
            v-for="callout in callouts"
            :key="callout.kind"
            :is-on="editor.formats.callout === callout.kind"
            :aria-pressed="editor.formats.callout === callout.kind"
            @click="insertOption(callout.kind)"
          >
            <span
              aria-hidden="true"
              class="grid size-5 flex-none place-items-center rounded-full text-[12.5px]/[20px] font-bold text-white"
              :style="{ background: CALLOUT_COLORS[callout.kind] }"
            >
              {{ callout.mark }}
            </span>
            <span class="font-medium">{{ callout.name }}</span>
          </MoreButton>
        </div>
        <div class="px-2.5 pt-3.5 pb-1.5 text-[14px] font-semibold">{{ t('Texto') }}</div>
        <div class="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-0.5">
          <MoreButton
            v-for="item in TEXT_OPTIONS"
            :key="item.option"
            :is-on="!!editor.formats[item.option as InlineTag]"
            :aria-pressed="!!editor.formats[item.option as InlineTag]"
            @click="insertOption(item.option)"
          >
            <AppIcon :path="item.icon" class="flex-none text-act" />
            <span class="font-medium">{{ item.label }}</span>
          </MoreButton>
        </div>
        <div class="flex items-center gap-2.5 pt-3.5 pl-2.5">
          <span class="flex-1 text-[14px] font-semibold">{{ t('Títulos menores') }}</span>
          <div role="group" class="flex gap-0.5 rounded-[10px] bg-fill p-0.75" :aria-label="t('Títulos menores')">
            <button
              v-for="heading in SMALL_HEADINGS"
              :key="heading.option"
              class="seg h-7.5 w-10 rounded-[7px] text-[13px] font-[650]"
              :class="{ on: editor.formats[heading.option] }"
              :aria-label="heading.label"
              :title="heading.label"
              :aria-pressed="!!editor.formats[heading.option]"
              @mousedown.prevent
              @click="insertOption(heading.option)"
            >
              {{ heading.text }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </ToolbarPopover>
</template>
