import { computed } from 'vue'
import { t } from '@/config/i18n'
import type { IconName } from '@/config/icons'
import { isBrowser } from '@/config/platform'
import { useFolderCommands, useNotebooksStore } from '@/modules/workspace'

export interface HomeAction {
  key: string
  label: string
  icon: IconName
  run: () => void
  isMain?: boolean
}

/** os botões da tela inicial: no computador abrem pastas e arquivos; no navegador, um ZIP */
export function useHomeActions() {
  const notebooks = useNotebooksStore()
  const { openFolder, openFile, openZip, newDocument } = useFolderCommands()

  const newOne: HomeAction = { key: 'new', label: t('Novo documento'), icon: 'write', run: newDocument }

  return computed<HomeAction[]>(() =>
    isBrowser
      ? [
          {
            key: 'zip',
            label: notebooks.isImporting ? t('Abrindo o ZIP…') : t('Abrir ZIP'),
            icon: 'folder',
            run: openZip,
            isMain: true,
          },
          newOne,
        ]
      : [
          { key: 'folder', label: t('Abrir pasta'), icon: 'folder', run: openFolder, isMain: true },
          { key: 'file', label: t('Abrir arquivo'), icon: 'file', run: openFile },
          newOne,
        ],
  )
}
