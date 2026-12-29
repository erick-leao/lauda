import { t } from '@/config/i18n'
import { isVsCode } from '@/config/platform'
import type { DocumentLink } from '@/modules/markdown'
import { openExternal } from '@/services/native/client'
import { useAppStore } from '@/stores/app.store'
import { folderOf, nameOf, resolveUrl } from '@/utils/path'
import { isExternal } from '@/utils/url'
import { pathForLink } from '../services/links'
import { vscodeService } from '../services/vscode.service'
import { useDocumentsStore } from '../stores/documents.store'
import { useFolderStore } from '../stores/folder.store'

/** abre o documento do link; se ele não existe, oferece criar */
export function useFollowLink() {
  const app = useAppStore()
  const documents = useDocumentsStore()
  const folder = useFolderStore()

  /** o VS Code abre qualquer arquivo da pasta, como um de código */
  const showOtherFile = ({ url }: DocumentLink) =>
    isVsCode && url ? vscodeService.show(resolveUrl(folderOf(documents.path), url.split('#')[0])) : false

  return async function follow(link: DocumentLink) {
    if (link.url && isExternal(link.url)) {
      openExternal(link.url).catch(() => {
        app.notice = t('Não consegui abrir o endereço.')
      })
      return
    }
    const found = documents.resolve(link)
    if (found) {
      documents.open(found.path, { anchor: found.anchor })
      return
    }
    if (await showOtherFile(link)) return
    const path = pathForLink(link, documents.path)
    app.question = {
      text: t('“{0}” ainda não existe.', nameOf(path)),
      confirm: t('Criar documento'),
      onConfirm: () => folder.createDocument(path),
    }
  }
}
