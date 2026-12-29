<script setup lang="ts">
import AppIcon from '@/components/shared/AppIcon.vue'
import { t } from '@/config/i18n'
import { FLOW_SHAPES, SHAPE_GALLERY } from '@/modules/mermaid'
import { useDiagramParts } from '../composables/useDiagramEditor'
import { shapeColor } from '../services/icons'
import ShapeIcon from './ShapeIcon.vue'

const { viewport, state, pointer } = useDiagramParts()

const sections = SHAPE_GALLERY.map(({ name, shapes }) => ({
  name,
  shapes: shapes.map((id) => ({ id, ...FLOW_SHAPES[id] })),
}))

function onClick(e: MouseEvent, shape: string) {
  if (!e.detail) pointer.createFromPalette(shape)
}
</script>

<template>
  <div
    data-floating
    class="glass absolute top-4 z-4 box-border max-h-[calc(100%-100px)] overflow-y-auto rounded-2xl px-3 pt-2.5 pb-3"
    :class="
      viewport.isRoomy.value ? 'left-52 w-[min(600px,calc(100%-224px))]' : 'left-16.5 w-[min(600px,calc(100%-80px))]'
    "
    role="dialog"
    :aria-label="t('Todos os formatos')"
  >
    <div class="flex items-center pr-0.5 pb-0.5 pl-2">
      <span class="flex-1 font-semibold">{{ t('Todos os formatos') }}</span>
      <button
        class="grid size-8 place-items-center rounded-lg"
        :aria-label="t('Fechar')"
        :title="t('Fechar')"
        @click="state.menu.value = null"
      >
        <AppIcon path="M3 3l8 8M11 3l-8 8" :size="14" :box="14" :stroke="1.7" />
      </button>
    </div>
    <template v-for="section in sections" :key="section.name">
      <div class="px-2 pt-2.5 pb-1 text-[13px] font-semibold text-sub">{{ section.name }}</div>
      <div class="grid grid-cols-[repeat(auto-fill,minmax(178px,1fr))] gap-0.5">
        <button
          v-for="shape in section.shapes"
          :key="shape.id"
          class="flex h-10 touch-none items-center gap-2.5 rounded-[9px] px-2.25 text-left font-medium"
          :aria-label="shape.name"
          :title="shape.since ? t('{0}: precisa do Mermaid {1} ou mais novo', shape.name, shape.since) : shape.name"
          @pointerdown="pointer.bringFromPalette($event, shape.id)"
          @click="onClick($event, shape.id)"
        >
          <ShapeIcon :path="shape.icon" class="flex-none" :style="{ color: shapeColor(shape.id) }" />
          <span class="one-line">{{ shape.name }}</span>
          <span v-if="shape.since" class="ml-auto text-[11.5px] text-sub">{{ shape.since }}+</span>
        </button>
      </div>
    </template>
    <p class="mx-2 mt-2.5 mb-0 text-[13px]/[1.45] text-sub">
      {{ t('Clique ou arraste para o desenho. O número ao lado é a versão do Mermaid que o leitor precisa ter.') }}
    </p>
  </div>
</template>
