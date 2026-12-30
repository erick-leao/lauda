import { language, systemLanguage, t } from '@/config/i18n'
import { useFolderStore } from '@/modules/workspace'
import { preferences } from '@/services/storage/preferences'
import { useAppStore } from '@/stores/app.store'

/** os textos são escolhidos quando a página carrega: trocar de idioma é salvar tudo e carregar de novo */
export function useLanguage() {
  const app = useAppStore()
  const folder = useFolderStore()

  async function changeLanguage(id: string) {
    if (id === language) return
    if (!(await folder.prepareReload())) {
      // o aviso aparece embaixo do documento
      app.isSettingsOpen = false
      app.notice = t('Ainda há mudanças que não consegui salvar. Não troquei de idioma para não perder nada.')
      return
    }
    // quem escolhe o idioma do computador volta a seguir o computador
    preferences.set('idioma', id === systemLanguage ? undefined : id)
    location.reload()
  }

  return { changeLanguage }
}
