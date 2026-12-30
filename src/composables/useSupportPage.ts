import { t } from '@/config/i18n'
import { SUPPORT_PAGE } from '@/config/links'
import { openExternal } from '@/services/native/client'
import { useAppStore } from '@/stores/app.store'

/** abre a página de apoio no navegador; diz se conseguiu. O Lauda não fica sabendo o que acontece lá */
export function useSupportPage() {
  const app = useAppStore()
  return async function open() {
    try {
      await openExternal(SUPPORT_PAGE)
      return true
    } catch {
      app.notice = t('Não consegui abrir o endereço.')
      return false
    }
  }
}
