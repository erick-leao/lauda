// O Bichinho: as orelhas são cantos de página, uma delas dobrada, e o rabo termina em #, o sinal de título.
import { curve, round } from '../../domain/shapes'
import type { Point, Skin } from '../../types/mascot.types'

const BODY = curve(
  [50, 14],
  [80, 14, 97, 36, 98, 64],
  [98.5, 78, 105, 88, 105, 104],
  [105, 129, 84, 140, 50, 140],
  [16, 140, -5, 129, -5, 104],
  [-5, 88, 1.5, 78, 2, 64],
  [3, 36, 20, 14, 50, 14],
)
const BELLY = curve(
  [50, 92],
  [70, 92, 80, 102, 80, 116],
  [80, 131, 68, 140, 50, 140],
  [32, 140, 20, 131, 20, 116],
  [20, 102, 30, 92, 50, 92],
)
const EAR = curve(
  [5, 52],
  [0, 34, -4, 10, 1, -10],
  [3, -17, 9, -18, 14, -13],
  [26, -2, 38, 10, 46, 22],
  [30, 40, 18, 48, 5, 52],
)
const INNER_EAR = curve(
  [11, 36],
  [7, 22, 5, 8, 7, -4],
  [8, -7, 10, -7, 12, -5],
  [20, 3, 27, 11, 33, 19],
  [25, 28, 18, 33, 11, 36],
)
/** a outra orelha é a mesma folha com o canto dobrado para a frente */
const BENT_EAR = curve(
  [95, 52],
  [99, 40, 101, 28, 101, 14],
  [92, 8, 84, 3, 76, -1],
  [68, 6, 60, 14, 54, 22],
  [70, 40, 82, 48, 95, 52],
)
const FOLD = curve(
  [76, -1],
  [84, 3, 93, 8, 101, 14],
  [101, 24, 98, 33, 94, 39],
  [90, 41, 86, 39, 84, 35],
  [80, 24, 77, 12, 76, -1],
)
const leftHalf = (points: Point[]) => points.map(([x, y]): Point => [Math.min(x, 50), y])
const LEFT_BODY = leftHalf(BODY)
const LEFT_BELLY = leftHalf(BELLY)

export const creature: Skin = {
  version: 'creature',
  top: -12,
  peek: 62,
  face: { x: 50, y: 60, gap: 21, reachX: 8, reachY: 9, eye: 1.28, mouth: 20, split: 50 },
  shoulder: (side) => [50 + side * 44, 92],
  hand: (side) => [50 + side * 57, 108],
  hip: (side) => [50 + side * 20, 134],
  hasArms: true,
  feet: [
    'M16 147a4 4 0 0 1-4-4c0-6 7-10 17-10s16 4 16 9a5 5 0 0 1-5 5z',
    'M60 147a5 5 0 0 1-5-5c0-5 6-9 16-9s17 4 17 10a4 4 0 0 1-4 4z',
  ],
  behind:
    '<g><path class="tail"/><g><path class="hash" d="M-4.5-11.5-8 11.5M7.5-11.5 4 11.5M-12.5-4.5h24M-13.5 4.5h24"/></g></g>',
  body: '<path class="skin ear"/><path class="inner-ear"/><path class="skin ear"/><path class="skin"/><path class="code"/><path class="belly"/><path class="code-belly"/><path class="belly fold"/>',
  cheeks: '<ellipse class="cheek" rx="7.5" ry="5"/><ellipse class="cheek" rx="7.5" ry="5"/>',
  draw({ body, behind, face, wag, bend, outline }) {
    const [ear, innerEar, bentEar, trunk, code, belly, codeBelly, fold] = body.children
    const isCode = face === 'code'
    body.classList.toggle('is-code', isCode)
    ear.setAttribute('d', outline(EAR))
    innerEar.setAttribute('d', outline(INNER_EAR))
    bentEar.setAttribute('d', outline(BENT_EAR))
    fold.setAttribute('d', outline(FOLD))
    trunk.setAttribute('d', outline(BODY))
    belly.setAttribute('d', outline(BELLY))
    code.setAttribute('d', face === 'visual' ? '' : outline(isCode ? BODY : LEFT_BODY))
    codeBelly.setAttribute('d', face === 'visual' ? '' : outline(isCode ? BELLY : LEFT_BELLY))

    const [tail, tip] = behind.firstElementChild!.children
    const swing = wag * 16
    const [x, y] = bend([92, 126])
    const tipX = x + 38 + swing * 0.4
    const tipY = y - 40 + Math.abs(swing) * 0.3
    const pulls = `${round(x + 22)} ${round(y + 8)} ${round(tipX + 6)} ${round(y - 6)}`
    tail.setAttribute('d', `M${round(x - 8)} ${round(y)}C${pulls} ${round(tipX)} ${round(tipY + 10)}`)
    tip.setAttribute('transform', `translate(${round(tipX)} ${round(tipY)}) rotate(${round(10 + swing)})`)
  },
}
