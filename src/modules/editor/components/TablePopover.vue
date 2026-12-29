<script setup lang="ts">
import { nextTick, useTemplateRef } from 'vue'
import { t } from '@/config/i18n'
import { useAppStore } from '@/stores/app.store'
import { useEditorParts } from '../composables/useEditor'
import { GRID_SIZE, useTablePopover } from '../composables/useTablePopover'
import { COLUMN_ACTIONS, ROW_ACTIONS, TABLE_ACTIONS } from '../services/table-edit'
import TableActionIcon from './TableActionIcon.vue'
import ToolbarPopover from './ToolbarPopover.vue'

/** abaixo desta largura as duas partes ficam uma embaixo da outra */
const SIDE_BY_SIDE_FROM = 556

const app = useAppStore()
const { tables } = useEditorParts()
const { size, setSize, moveSize, sizeLabel, insert, isInTable, run, preview } = useTablePopover()

const cells = Array.from({ length: GRID_SIZE ** 2 }, (_, index) => ({
  row: Math.floor(index / GRID_SIZE) + 1,
  column: (index % GRID_SIZE) + 1,
}))
const groups = [
  { name: t('Linha§tabela'), actions: ROW_ACTIONS },
  { name: t('Coluna'), actions: COLUMN_ACTIONS },
]

const grid = useTemplateRef('grid')
async function onGridKey(e: KeyboardEvent) {
  const index = moveSize(e.key)
  if (index === null) return
  e.preventDefault()
  await nextTick()
  grid.value!.querySelectorAll('button')[index]?.focus()
}
</script>

<template>
  <ToolbarPopover tool="table" :label="t('Tabela')">
    <div
      class="flex gap-4"
      :class="{ 'max-h-[calc(100vh-190px)] flex-col overflow-y-auto': app.windowWidth < SIDE_BY_SIDE_FROM }"
    >
      <div>
        <div class="pb-2.5 text-[14px] font-semibold" aria-live="polite">{{ sizeLabel }}</div>
        <div ref="grid" class="grid grid-cols-[repeat(10,22px)] gap-0.75" @keydown="onGridKey">
          <button
            v-for="{ row, column } in cells"
            :key="`${row},${column}`"
            class="cell"
            :class="{ on: row <= size.rows && column <= size.columns }"
            :aria-label="t('{0} por {1}', row, column)"
            :tabindex="row === Math.max(1, size.rows) && column === Math.max(1, size.columns) ? 0 : -1"
            @mousedown.prevent
            @mouseenter="setSize(row, column)"
            @click="insert(row, column)"
          />
        </div>
      </div>
      <div
        v-if="isInTable"
        class="tm box-border flex w-[243px] flex-none flex-col"
        :class="app.windowWidth < SIDE_BY_SIDE_FROM ? '-order-1' : 'border-l border-line pl-3.5'"
      >
        <template v-for="group in groups" :key="group.name">
          <div class="px-1 pb-1.5 text-[13px] font-semibold text-sub">{{ group.name }}</div>
          <div role="group" class="mb-3 grid grid-cols-3 gap-1" :aria-label="group.name">
            <button
              v-for="action in group.actions"
              :key="action"
              class="flex h-17.5 flex-col items-center justify-center gap-1.5 rounded-[11px] text-[13px]"
              :class="{ on2: tables.previewed.value === action, rm: TABLE_ACTIONS[action].isRemoval }"
              :aria-label="TABLE_ACTIONS[action].name"
              @mousedown.prevent
              @mouseenter="preview(action)"
              @mouseleave="tables.endPreview"
              @click="run(action)"
            >
              <TableActionIcon :info="TABLE_ACTIONS[action]" :size="26" />
              <span>{{ TABLE_ACTIONS[action].short }}</span>
            </button>
          </div>
        </template>
        <button
          class="rm mt-auto flex h-8.5 flex-col items-center justify-center rounded-[11px] text-[13px] font-[550] text-danger"
          @mousedown.prevent
          @mouseenter="preview('table-remove')"
          @mouseleave="tables.endPreview"
          @click="run('table-remove')"
        >
          {{ t('Remover tabela') }}
        </button>
      </div>
    </div>
  </ToolbarPopover>
</template>
