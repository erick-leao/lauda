<script setup lang="ts">
import SegmentedControl from '@/components/shared/SegmentedControl.vue'
import ToggleSwitch from '@/components/shared/ToggleSwitch.vue'
import { t } from '@/config/i18n'
import { MascotPortrait, useMascotStore } from '@/modules/mascot'
import type { MascotMovement, MascotSize, MascotSpot, MascotVersion } from '@/types/mascot.types'
import SettingRow from './SettingRow.vue'

const mascot = useMascotStore()

const versions: { value: MascotVersion; label: string }[] = [
  { value: 'creature', label: t('Bichinho') },
  { value: 'sheet', label: t('Folha') },
]
const sizes: { value: MascotSize; label: string }[] = [
  { value: 'small', label: t('Pequeno') },
  { value: 'medium', label: t('Médio') },
  { value: 'large', label: t('Grande') },
]
const places: { value: MascotSpot['place']; label: string }[] = [
  { value: 'bar', label: t('Na barra') },
  { value: 'list', label: t('Na lista') },
  { value: 'loose', label: t('Solto') },
]
const movements: { value: MascotMovement; label: string }[] = [
  { value: 'full', label: t('Completo') },
  { value: 'calm', label: t('Suave') },
]
</script>

<template>
  <SettingRow
    v-slot="{ id, detailId }"
    :label="t('Mostrar o Laudinho')"
    :detail="t('Ele acompanha o que você escreve e lê.')"
  >
    <ToggleSwitch :id="id" v-model="mascot.settings.isVisible" :aria-describedby="detailId" />
  </SettingRow>
  <template v-if="mascot.settings.isVisible">
    <SettingRow :label="t('Versão')">
      <div role="group" class="flex gap-2" :aria-label="t('Versão')">
        <button
          v-for="version in versions"
          :key="version.value"
          class="flex w-28 flex-col items-center gap-1.5 rounded-xl border border-line px-2 pt-4 pb-2 text-[13px] font-[550]"
          :class="{ on: version.value === mascot.settings.version }"
          :aria-pressed="version.value === mascot.settings.version"
          @click="mascot.settings.version = version.value"
        >
          <MascotPortrait
            :version="version.value"
            :is-chosen="version.value === mascot.settings.version"
            class="h-18 w-14"
          />
          {{ version.label }}
        </button>
      </div>
    </SettingRow>
    <SettingRow :label="t('Tamanho')">
      <SegmentedControl v-model="mascot.settings.size" :options="sizes" :aria-label="t('Tamanho')" />
    </SettingRow>
    <SettingRow :label="t('Lugar')" :detail="t('Ou segure pela mão e solte onde quiser.')">
      <SegmentedControl v-model="mascot.place" :options="places" :aria-label="t('Lugar')" />
    </SettingRow>
    <SettingRow :label="t('Movimento')" :detail="t('No suave, ele não pula nem faz cenas.')">
      <SegmentedControl v-model="mascot.movement" :options="movements" :aria-label="t('Movimento')" />
    </SettingRow>
    <SettingRow
      v-if="mascot.movement === 'full'"
      :label="t('Cenas')"
      :detail="t('Ele apronta quando o Lauda fica parado ou atrás de outra janela.')"
    >
      <button class="h-9 rounded-[10px] bg-fill px-3.5 text-[13px] font-[550]" @click="mascot.showScene">
        {{ t('Ver uma cena') }}
      </button>
    </SettingRow>
    <SettingRow
      v-slot="{ id, detailId }"
      :label="t('Balões de fala')"
      :detail="t('Ele cumprimenta e, de vez em quando, comenta o que você escreve.')"
    >
      <ToggleSwitch :id="id" v-model="mascot.settings.canTalk" :aria-describedby="detailId" />
    </SettingRow>
    <SettingRow
      v-if="mascot.movement === 'full'"
      v-slot="{ id, detailId }"
      :label="t('Chapéu')"
      :detail="t('No máximo a cada três meses, ele mostra o que tem no chapéu e convida a apoiar o Lauda.')"
    >
      <ToggleSwitch :id="id" v-model="mascot.settings.canInvite" :aria-describedby="detailId" />
    </SettingRow>
  </template>
</template>
