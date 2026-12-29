// O texto em português é a chave; cada outro idioma é um arquivo <código>.json nesta pasta.
// "§" separa um contexto que só ajuda a traduzir, como em 'Linha§tabela'.
// O idioma é escolhido quando a página carrega: trocar é salvar a escolha e carregar de novo.
import { preferences } from '@/services/storage/preferences'
import { setup } from '@/services/vscode/client'
import en from './en.json'

type Dictionary = Record<string, string>

const DICTIONARIES: Record<string, Dictionary> = { pt: { _nome: 'Português', _local: 'pt-BR' }, en }

export const systemLanguage =
  (setup ? [setup.language] : navigator.languages || [navigator.language || 'en'])
    .map((l) => l.slice(0, 2).toLowerCase())
    .find((l) => DICTIONARIES[l]) || 'en'

const chosen = preferences.get('idioma')
export const language = chosen && DICTIONARIES[chosen] ? chosen : systemLanguage
export const dictionary = DICTIONARIES[language]
export const locale = dictionary._local
export const languageName = dictionary._nome

export const languages = Object.keys(DICTIONARIES).map((id) => ({ id, name: DICTIONARIES[id]._nome }))

/** o texto no idioma do app, com {0}, {1}… trocados pelos valores */
export function t(text: string, ...values: unknown[]): string {
  return (dictionary[text] ?? text.split('§')[0]).replace(/\{(\d)\}/g, (_, i) => String(values[i] ?? ''))
}

/** t() para quantidades: escolhe entre o texto de um e o de vários, com o número em {0} */
export function tn(count: number, one: string, many: string, ...values: unknown[]): string {
  return t(count === 1 ? one : many, count, ...values)
}
