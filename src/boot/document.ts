// O que a página precisa saber antes de aparecer: o idioma, o sistema e os textos que o CSS mostra.
import { locale, t } from '@/config/i18n'
import { isBrowser, isMac } from '@/config/platform'

const page = document.documentElement
page.lang = locale
// as duas dizem onde ficam os botões da janela: no Mac à esquerda, no navegador em lugar nenhum
page.classList.toggle('mac', isMac && !isBrowser)
page.classList.toggle('web', isBrowser)

const CSS_TEXTS = {
  '--text-page-break': t('Quebra de página'),
  '--text-caption': t('Escreva uma legenda'),
  '--text-missing-image': t('Imagem não encontrada:') + ' ',
}
for (const [name, text] of Object.entries(CSS_TEXTS)) page.style.setProperty(name, JSON.stringify(text))
