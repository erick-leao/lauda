import { computed } from 'vue'
import { t, tn } from '@/config/i18n'
import type { IconName } from '@/config/icons'
import { isBrowser } from '@/config/platform'
import { useFolderStore, useNotebooksStore, useRecentsStore } from '@/modules/workspace'

const SHOWN = 6

export interface RecentItem {
  key: string
  icon: IconName
  name: string
  detail: string
  open: () => void
  /** só no navegador, onde o caderno está guardado: a pergunta e o que fazer se a pessoa confirmar */
  removal?: { question: string; confirm: () => void }
}

const documentCount = (count: number) => tn(count, '{0} documento', '{0} documentos')

/** o que foi aberto por último, ou os cadernos guardados no navegador; na primeira vez, o caderno de exemplo */
export function useRecents() {
  const folder = useFolderStore()
  const notebooks = useNotebooksStore()
  const recents = useRecentsStore()

  const example: RecentItem = {
    key: 'example',
    icon: 'folder',
    name: t('Caderno de exemplo'),
    detail: t('Para experimentar. Nada é salvo.'),
    open: folder.openExample,
  }

  const recentItems = () =>
    recents.list.slice(0, SHOWN).map((item): RecentItem => ({
      key: item.c,
      icon: item.k === 'dir' ? 'folder' : 'document',
      name: item.n,
      detail: item.k === 'dir' ? documentCount(parseInt(String(item.s))) : String(item.s),
      open: () => folder.open(item.c),
    }))

  // todos aparecem: um caderno fora da lista ocuparia espaço sem que ninguém pudesse apagá-lo
  const notebookItems = () =>
    notebooks.list.map(({ name, documentCount: count, hasChanges }): RecentItem => ({
      key: name,
      icon: 'folder',
      name,
      detail: hasChanges ? t('{0}, com mudanças por baixar', documentCount(count)) : documentCount(count),
      open: () => folder.open(name),
      removal: {
        question: hasChanges
          ? t('Apagar deste navegador? As mudanças que você não baixou se perdem.')
          : t('Apagar deste navegador?'),
        confirm: () => notebooks.remove(name),
      },
    }))

  return computed<RecentItem[]>(() => {
    const items = isBrowser ? notebookItems() : recentItems()
    return items.length ? items : [example]
  })
}
