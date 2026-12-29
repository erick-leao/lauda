import { t } from '@/config/i18n'
import { escapeHtml } from '@/utils/text'
import type { CalloutKind } from '../types/markdown.types'

export const CALLOUTS: Record<CalloutKind, { name: string; mark: string }> = {
  NOTE: { name: t('Nota'), mark: 'i' },
  TIP: { name: t('Dica'), mark: '✓' },
  IMPORTANT: { name: t('Importante'), mark: '!' },
  WARNING: { name: t('Atenção'), mark: '!' },
  CAUTION: { name: t('Cuidado'), mark: '!' },
}

export const calloutKind = (text: string) => {
  const kind = text.toUpperCase()
  return kind in CALLOUTS ? (kind as CalloutKind) : undefined
}

/** os atributos que fazem uma citação aparecer como destaque */
export const calloutAttributes = (kind: CalloutKind) =>
  ` data-c="${kind}" data-t="${escapeHtml(CALLOUTS[kind].name)}" data-i="${CALLOUTS[kind].mark}"`
