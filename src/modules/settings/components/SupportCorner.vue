<script setup lang="ts">
// O pé do menu das configurações: o Laudinho assobia e aponta para o apoio. Um clique nele mostra o que há no chapéu.
import { computed, ref } from 'vue'
import { useSupportPage } from '@/composables/useSupportPage'
import { t } from '@/config/i18n'
import { MascotWhistler, useMascotStore } from '@/modules/mascot'
import { useAppStore } from '@/stores/app.store'

const app = useAppStore()
const mascot = useMascotStore()
const openSupportPage = useSupportPage()
/** na tela inicial, e no movimento suave, ele não faz cenas */
const canShowHat = computed(() => mascot.movement === 'full' && !app.isHomeOpen)

/** o botão balança a cada cutucada dele */
const isPoked = ref(false)
function onPoke() {
  isPoked.value = true
  setTimeout(() => (isPoked.value = false), 110)
}
</script>

<template>
  <div class="flex items-end gap-3 p-3">
    <template v-if="mascot.settings.isVisible">
      <button
        v-if="canShowHat"
        class="relative z-1 -mb-1 flex-none rounded-lg hover:bg-transparent"
        :aria-label="t('Ver o que tem no chapéu do Laudinho')"
        :title="t('O que tem no chapéu?')"
        @click="mascot.showHat"
      >
        <MascotWhistler :key="mascot.settings.version" class="h-16.5 w-13" @poke="onPoke" />
      </button>
      <MascotWhistler
        v-else
        :key="mascot.settings.version + mascot.movement"
        class="relative z-1 -mb-1 h-16.5 w-13 flex-none"
      />
    </template>
    <button
      class="support min-h-11 flex-1 rounded-xl px-1.5 text-[13px]/[1.25] font-semibold"
      :class="{ 'is-poked': isPoked }"
      :title="t('Abre a página de apoio no navegador.')"
      @click="openSupportPage"
    >
      {{ t('Apoie o Lauda') }}
    </button>
  </div>
</template>
