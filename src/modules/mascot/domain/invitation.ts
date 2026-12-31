// Quando o Laudinho pode mostrar o chapéu, que leva à página de apoio. É raro de propósito: um convite, e não uma cobrança.
const DAY = 86_400_000
/** quem acabou de conhecer o Lauda ainda não tem o que agradecer */
const BEFORE_FIRST = 14 * DAY
const BETWEEN = 90 * DAY
/** a volta de uma pausa de verdade, e não de uma olhada em outra janela */
const PAUSE = 120_000

export interface HatHistory {
  /** desde quando ele acompanha a pessoa */
  since: number
  /** a última vez em que ela viu que havia algo no chapéu */
  seen?: number
}

export const isHatDue = ({ since, seen }: HatHistory, now: number) =>
  seen === undefined ? now - since >= BEFORE_FIRST : now - seen >= BETWEEN

export const isLongPause = (duration: number) => duration >= PAUSE
