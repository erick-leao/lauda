import type { MascotVersion } from '@/types/mascot.types'

export type Point = [x: number, y: number]
/** -1 à esquerda, 1 à direita */
export type Side = -1 | 1

/** o rosto muda com o modo do editor: no Código, ele é feito de letras; no Dividido, metade de cada */
export type Face = 'visual' | 'code' | 'split'
export type Mood = 'calm' | 'surprise' | 'effort' | 'dizzy' | 'sad'
/** em pé, só com os olhos de fora, ou fora da tela */
export type Posture = 'up' | 'peeking' | 'gone'

/** a placa do coelho: o convite para apoiar, ou o obrigado de depois */
export type SignKind = 'invite' | 'thanks'
/** onde está quem segura a placa, na janela, e quanto mede um ponto do desenho dele */
export interface SignSpot {
  x: number
  y: number
  unit: number
}

/** o que o desenho de uma versão recebe para se mostrar */
export interface SkinState {
  face: Face
  /** -1 a 1: para que lado o rabo está */
  wag: number
  /** onde um ponto do corpo aparece quando ele enverga, engorda ou amassa */
  bend: (point: Point) => Point
  /** o contorno que passa por esses pontos, já envergado */
  outline: (points: Point[]) => string
  body: Element
  behind: Element
}

/** uma versão do Laudinho, num quadro de 100 por 140, com o pé no y 147 */
export interface Skin {
  version: MascotVersion
  /** onde a cabeça começa */
  top: number
  /** quanto ele desce para ficar só com os olhos de fora */
  peek: number
  face: {
    x: number
    y: number
    /** do meio do rosto até cada olho */
    gap: number
    /** quanto o rosto anda para acompanhar o olhar */
    reachX: number
    reachY: number
    eye: number
    /** dos olhos até a boca */
    mouth: number
    /** onde o rosto se divide no modo Dividido */
    split: number
  }
  shoulder: (side: Side) => Point
  hand: (side: Side) => Point
  hip: (side: Side) => Point
  /** o braço aparece sempre, e não só quando ele estica */
  hasArms: boolean
  feet: [left: string, right: string]
  behind: string
  body: string
  cheeks: string
  draw: (state: SkinState) => void
}
