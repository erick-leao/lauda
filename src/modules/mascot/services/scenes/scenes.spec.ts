// Cada cena, nas duas versões: chega ao fim sozinha e, parada em qualquer ponto, não deixa nada para trás.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MascotVersion } from '@/types/mascot.types'
import { Character } from '../character'
import { Stage } from '../stage'
import { SCENES } from '.'

const LONGEST = 40_000

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

function open(version: MascotVersion) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  const buddy = new Character(svg, { version })
  buddy.stay('up')
  return { svg, buddy, stage: new Stage(buddy) }
}

const leftovers = ({ buddy }: ReturnType<typeof open>) =>
  buddy.stageBehind.children.length + buddy.stageFront.children.length

function expectAtHome(opened: ReturnType<typeof open>) {
  const { buddy } = opened
  expect(leftovers(opened)).toBe(0)
  expect({ x: buddy.x, y: buddy.y, face: buddy.face, mood: buddy.mood }).toEqual({
    x: 0,
    y: 0,
    face: 'visual',
    mood: 'calm',
  })
  // parado, ele não pede mais quadros
  expect(vi.getTimerCount()).toBe(0)
}

describe.each(['sheet', 'creature'] as const)('as cenas, na versão %s', (version) => {
  it.each(SCENES.map((scene, i) => ({ i, scene })))('a cena $i chega ao fim', async ({ scene }) => {
    const opened = open(version)
    const end = vi.fn()
    opened.stage.play(scene).then(end)
    let most = 0
    for (let time = 0; time < LONGEST && !end.mock.calls.length; time += 250) {
      await vi.advanceTimersByTimeAsync(250)
      most = Math.max(most, leftovers(opened))
    }
    expect(end).toHaveBeenCalledWith(true)
    expect(most).toBeGreaterThan(0)
    await vi.advanceTimersByTimeAsync(4000)
    expectAtHome(opened)
  })
})

// a versão muda só o desenho, então metade das cenas vai com cada uma
const halves = SCENES.map((scene, i) => ({ i, scene, version: i % 2 ? ('sheet' as const) : ('creature' as const) }))
it.each(halves)('a cena $i, na versão $version, para em qualquer ponto', async ({ scene, version }) => {
  for (const time of [100, 1700, 4300, 7900]) {
    const opened = open(version)
    const end = vi.fn()
    opened.stage.play(scene).then(end)
    await vi.advanceTimersByTimeAsync(time)
    opened.stage.stop()
    await vi.advanceTimersByTimeAsync(4000)
    expect(end).toHaveBeenCalledWith(false)
    expectAtHome(opened)
  }
})
