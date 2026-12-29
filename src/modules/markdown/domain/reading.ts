import { plainText } from './links'

const WORDS_PER_MINUTE = 200

export const countWords = (markdown: string) =>
  (plainText(markdown).match(/[\p{L}\d]+(?:[-'][\p{L}\d]+)*/gu) || []).length

export const minutesToRead = (words: number) => Math.max(1, Math.round(words / WORDS_PER_MINUTE))
