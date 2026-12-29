<script setup lang="ts">
import { computed } from 'vue'
import { t } from '@/config/i18n'
import { useItemMenuStore } from '../stores/item-menu.store'
import ItemMenuActions from './ItemMenuActions.vue'
import MoveItemPanel from './MoveItemPanel.vue'
import RemoveItemPanel from './RemoveItemPanel.vue'

const menu = useItemMenuStore()
const panel = computed(() => ({ actions: ItemMenuActions, move: MoveItemPanel, remove: RemoveItemPanel })[menu.step])
</script>

<template>
  <div
    v-if="menu.row"
    class="pop glass absolute z-7 box-border flex flex-col rounded-[13px] p-1.5"
    :role="menu.step === 'actions' ? 'menu' : menu.step === 'remove' ? 'alertdialog' : 'dialog'"
    :aria-label="menu.step === 'move' ? t('Mover “{0}” para…', menu.row.name) : menu.row.name"
    :style="{
      left: menu.position.x + 'px',
      top: menu.position.y + 'px',
      width: menu.width + 'px',
      maxHeight: menu.maxHeight + 'px',
    }"
  >
    <component :is="panel" :key="menu.row.type + menu.row.path" :row="menu.row" />
  </div>
</template>
