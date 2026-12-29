<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import { t, tn } from '@/config/i18n'
import { useAppStore } from '@/stores/app.store'
import { useItemActions } from '../composables/useItemActions'
import type { FileRow } from '../services/file-tree'

const props = defineProps<{ row: FileRow }>()
const app = useAppStore()
const { remove, removalOf, removeLabel, usesTrash } = useItemActions()

const { insideCount, linkingCount } = removalOf(props.row)
const question = usesTrash.value ? t('Mover “{0}” para a Lixeira?', props.row.name) : t('Apagar “{0}”?', props.row.name)
const details = [
  insideCount && tn(insideCount, 'Vai junto {0} documento de dentro.', 'Vão juntos {0} documentos de dentro.'),
  props.row.type === 'folder' && t('Também os outros arquivos da pasta.'),
  linkingCount && tn(linkingCount, '{0} outro documento tem link para cá.', '{0} outros documentos têm link para cá.'),
  !usesTrash.value && t('Não dá para desfazer.'),
].filter(Boolean)

const cancelButton = useTemplateRef('cancel')
onMounted(() => cancelButton.value!.focus({ preventScroll: true }))
</script>

<template>
  <div class="flex flex-col gap-3 p-2.25">
    <div>
      <div class="font-semibold wrap-anywhere">{{ question }}</div>
      <div v-if="details.length" class="mt-1 text-[13px]/[1.45] text-sub">{{ details.join(' ') }}</div>
    </div>
    <div class="flex gap-2">
      <button
        class="h-8.5 rounded-[9px] bg-danger/10 px-3.5 whitespace-nowrap font-[550] text-danger hover:bg-danger/15"
        @click="remove(row)"
      >
        {{ removeLabel }}
      </button>
      <button ref="cancel" class="h-8.5 rounded-[9px] px-3.5 font-[550]" @click="app.popover = null">
        {{ t('Cancelar') }}
      </button>
    </div>
  </div>
</template>
