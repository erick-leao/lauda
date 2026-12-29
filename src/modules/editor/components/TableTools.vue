<script setup lang="ts">
import { computed } from 'vue'
import { t } from '@/config/i18n'
import { useEditorParts } from '../composables/useEditor'
import type { Box, Preview } from '../services/table-geometry'
import TableActionBar from './TableActionBar.vue'

const { tables } = useEditorParts()
const { hovered, geometry, openBar, preview } = tables

const px = ({ left, top, width, height }: Box) => ({
  left: left + 'px',
  top: top + 'px',
  width: width + 'px',
  height: height + 'px',
})

const PREVIEW_CLASSES: Record<Preview['kind'], string> = {
  line: 'bg-act',
  area: 'bg-accent/9 shadow-[inset_0_0_0_2px_var(--act)]',
  removal: 'bg-danger/14 shadow-[inset_0_0_0_2px_var(--red)]',
}

/** as alças ficam no meio da borda da coluna e da linha sob o mouse */
const grips = computed(() => {
  if (!geometry.value || openBar.value) return []
  const { table, row, column } = geometry.value
  return [
    {
      axis: 'column' as const,
      name: 'col',
      label: t('Ações da coluna'),
      box: { left: column.left + column.width / 2 - 15, top: table.top - 6.5, width: 30, height: 13 },
    },
    {
      axis: 'row' as const,
      name: 'row',
      label: t('Ações da linha'),
      box: { left: table.left - 6.5, top: row.top + row.height / 2 - 15, width: 13, height: 30 },
    },
  ]
})

const appender = computed(() => {
  if (!geometry.value || openBar.value || !hovered.value?.edge) return null
  const { table } = geometry.value
  return hovered.value.edge === 'bottom'
    ? {
        label: t('Nova linha no fim'),
        box: { left: table.left, top: table.top + table.height + 5, width: table.width, height: 16 },
        run: tables.appendRow,
      }
    : {
        label: t('Nova coluna no fim'),
        box: { left: table.left + table.width + 5, top: table.top, width: 16, height: table.height },
        run: tables.appendColumn,
      }
})
</script>

<template>
  <div
    v-if="preview"
    class="hot pointer-events-none absolute transition-[left,top,width,height] duration-[.12s] ease-[ease]"
    :class="PREVIEW_CLASSES[preview.kind]"
    :style="{ ...px(preview.box), borderRadius: preview.radius }"
  />
  <button
    v-for="grip in grips"
    :key="grip.axis"
    class="tc gr"
    :class="grip.name"
    :aria-label="grip.label"
    tabindex="-1"
    :style="px(grip.box)"
    @mousedown.prevent
    @mouseenter="tables.open(grip.axis)"
    @click="tables.open(grip.axis)"
  />
  <button
    v-if="appender"
    class="tc bar"
    :aria-label="appender.label"
    tabindex="-1"
    :style="px(appender.box)"
    @mousedown.prevent
    @click="appender.run"
  />
  <TableActionBar v-if="openBar && geometry" />
</template>
