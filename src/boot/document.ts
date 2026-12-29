// O que a página precisa saber antes de aparecer: o idioma, o sistema e os textos que o CSS mostra.
import { locale, t } from '@/config/i18n'
import { isMac } from '@/config/platform'

const page = document.documentElement
page.lang = locale
page.classList.toggle('mac', isMac)

const CSS_TEXTS = {
  '--text-page-break': t('Quebra de página'),
  '--text-comment': t('Comentário'),
  '--text-caption': t('Escreva uma legenda'),
  '--text-missing-image': t('Imagem não encontrada:') + ' ',
}
for (const [name, text] of Object.entries(CSS_TEXTS)) page.style.setProperty(name, JSON.stringify(text))
