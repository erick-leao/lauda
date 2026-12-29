import { computed } from 'vue'
import { t, tn } from '@/config/i18n'
import type { IconName } from '@/config/icons'
import { useFolderStore, useRecentsStore } from '@/modules/workspace'
import { useAppStore } from '@/stores/app.store'

const SHOWN = 6

export interface RecentItem {
  key: string
  icon: IconName
  name: string
  detail: string
  open: () => void
}

/** o que foi aberto por último; na primeira vez, o caderno de exemplo */
export function useRecents() {
  const app = useAppStore()
  const folder = useFolderStore()
  const recents = useRecentsStore()

  const example: RecentItem = {
    key: 'example',
    icon: 'folder',
    name: t('Caderno de exemplo'),
    detail: t('Para experimentar. Nada é salvo.'),
    open() {
      folder.root = null
      app.isHomeOpen = false
      app.homeError = null
    },
  }

  return computed<RecentItem[]>(() => {
    const items = recents.list.slice(0, SHOWN).map((item): RecentItem => ({
      key: item.c,
      icon: item.k === 'dir' ? 'folder' : 'document',
      name: item.n,
      detail: item.k === 'dir' ? tn(parseInt(String(item.s)), '{0} documento', '{0} documentos') : String(item.s),
      open: () => folder.open(item.c),
    }))
    return items.length ? items : [example]
  })
}
