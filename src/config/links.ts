// Os endereços de fora que o Lauda abre no navegador.
import { language } from './i18n'

const REPOSITORY = 'https://github.com/erick-leao/lauda/blob/main/docs'

/** a página de apoio mora no repositório: o jeito de apoiar pode mudar sem uma versão nova do app */
export const SUPPORT_PAGE = `${REPOSITORY}/${language === 'pt' ? 'apoiar' : 'support'}.md`
