<script setup lang="ts">
import { computed } from 'vue'
import { t } from '@/config/i18n'
import { clamp } from '@/utils/text'
import { useEditorParts } from '../composables/useEditor'
import { COLUMN_ACTIONS, ROW_ACTIONS, TABLE_ACTIONS } from '../services/table-edit'
import type { TableAction } from '../types/editor.types'
import TableActionIcon from './TableActionIcon.vue'

const { tables } = useEditorParts()
const { hovered, geometry, openBar, previewed } = tables

const LONG = 117
const SHORT = 38
/** a barra se abre debaixo do mouse: só responde depois que a pessoa a viu */
const PREVIEW_AFTER = 220
const CLICK_AFTER = 320

const isColumn = computed(() => openBar.value!.axis === 'column')
const actions = computed(() => (isColumn.value ? COLUMN_ACTIONS : ROW_ACTIONS))
const name = computed(() => (isColumn.value ? t('Ações da coluna') : t('Ações da linha')))

const place = computed(() => {
  const { table, pageWidth } = geometry.value!
  const { x, y } = openBar.value!
  const width = isColumn.value ? LONG : SHORT
  const left = isColumn.value ? x - LONG / 2 : table.left + 7 - SHORT
  return {
    left: clamp(left, 2, pageWidth - width - 2),
    top: isColumn.value ? table.top + 7 - SHORT : y - LONG / 2,
    width,
    height: isColumn.value ? SHORT : LONG,
  }
})
const barStyle = computed(() => ({
  left: place.value.left + 'px',
  top: place.value.top + 'px',
  width: place.value.width + 'px',
  height: place.value.height + 'px',
}))

const tip = computed(() => TABLE_ACTIONS[previewed.value as TableAction]?.name)
const tipStyle = computed(() => {
  const { left, top, width } = place.value
  return { left: (isColumn.value ? Math.max(70, left + width / 2) : left) + 'px', top: top - 32 + 'px' }
})

const isTooSoon = (delay: number) => Date.now() - openBar.value!.at < delay

function preview(action: TableAction) {
  if (previewed.value !== action && !isTooSoon(PREVIEW_AFTER)) tables.showPreview(action, hovered.value)
}

function run(action: TableAction) {
  if (isTooSoon(CLICK_AFTER)) return
  tables.run(action, hovered.value!, { keepsTools: true })
  if (hovered.value) tables.showPreview(action, hovered.value)
}
</script>

<template>
  <div
    class="tc cap glass box-border flex items-center gap-0.5 rounded-xl p-0.75"
    :class="isColumn ? 'origin-[50%_100%]' : 'origin-[100%_50%] flex-col'"
    role="toolbar"
    :aria-label="name"
    :style="barStyle"
    @mousedown.prevent
    @mouseleave="tables.closeBar"
  >
    <button
      v-for="action in actions"
      :key="action"
      class="grid flex-1 place-items-center self-stretch rounded-[9px]"
      :class="{ on2: previewed === action, rm: TABLE_ACTIONS[action].isRemoval }"
      :aria-label="TABLE_ACTIONS[action].name"
      tabindex="-1"
      @mousemove="preview(action)"
      @mouseleave="tables.endPreview"
      @click="run(action)"
    >
      <TableActionIcon :info="TABLE_ACTIONS[action]" :size="22" />
    </button>
  </div>
  <div
    v-if="tip"
    class="tip pointer-events-none absolute z-2 rounded-lg bg-ink px-2.25 py-0.75 text-[13px]/[20px] font-[550] whitespace-nowrap text-page"
    :class="{ '-translate-x-1/2': isColumn }"
    :style="tipStyle"
  >
    {{ tip }}
  </div>
</template>
