// A Folha: a folha do logo, de 100 por 140, com um rosto. A margem em L é o corpo dela.
import { arc, line } from '../../domain/shapes'
import type { Point, Skin } from '../../types/mascot.types'

const MARGIN: Point[] = [
  ...line(12, 0, 30, 0, 2),
  ...line(30, 0, 30, 102),
  ...arc(38, 102, 8, 180, 90),
  ...line(38, 110, 100, 110, 3),
  ...arc(88, 128, 12, 0, 90),
  ...arc(12, 128, 12, 90, 180),
  ...line(0, 128, 0, 12),
  ...arc(12, 12, 12, 180, 270),
]
const FRONT: Point[] = [
  ...line(30, 0, 88, 0, 3),
  ...arc(88, 12, 12, 270, 360),
  ...line(100, 12, 100, 110),
  ...arc(38, 102, 8, 90, 180),
  ...line(30, 102, 30, 0),
]
const LEFT_HALF: Point[] = [
  ...line(30, 0, 65, 0, 3),
  ...line(65, 0, 65, 110),
  ...arc(38, 102, 8, 90, 180),
  ...line(30, 102, 30, 0),
]

export const sheet: Skin = {
  version: 'sheet',
  top: 0,
  peek: 80,
  face: { x: 65, y: 47, gap: 14, reachX: 11, reachY: 15, eye: 1, mouth: 21, split: 65 },
  shoulder: (side) => [50 + side * 47, 84],
  hand: (side) => [50 + side * 54, 100],
  hip: (side) => [50 + side * 20, 136],
  hasArms: false,
  feet: [
    'M26 136h15v8a3 3 0 0 1-3 3H25a4 4 0 0 1-4-4q0-3 5-3z',
    'M64 136h15v4q5 0 5 3a4 4 0 0 1-4 4H67a3 3 0 0 1-3-3z',
  ],
  behind: '',
  body: '<path class="margin"/><path class="front"/><path class="code"/>',
  cheeks: '',
  draw({ body, face, outline }) {
    const [margin, front, code] = body.children
    margin.setAttribute('d', outline(MARGIN))
    front.setAttribute('d', outline(FRONT))
    code.setAttribute('d', face === 'visual' ? '' : outline(face === 'code' ? FRONT : LEFT_HALF))
  },
}
