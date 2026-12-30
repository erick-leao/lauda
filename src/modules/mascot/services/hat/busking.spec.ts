// O chapéu, nas duas versões: sem clique, acaba sozinho; com clique, o coelho sai e espera a resposta à placa.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MascotVersion } from '@/types/mascot.types'
import type { SignKind } from '../../types/mascot.types'
import { Character } from '../character'
import { Stage, type Scene } from '../stage'
import { busking, thanking, type HatHost } from './busking'

const LONGEST = 60_000

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

function open(version: MascotVersion = 'creature', room = 400, isCalm = false) {
  const buddy = new Character(document.createElementNS('http://www.w3.org/2000/svg', 'svg'), { version, isCalm })
  buddy.stay('up')
  const signs: SignKind[] = []
  const seen = { signs, isOpen: false, noticed: 0 }
  const reply: ReturnType<HatHost['reply']> = { answer: null, isReading: false }
  const host: HatHost = {
    mouse: () => [-5000, -5000],
    room: () => room,
    openSign: (kind) => {
      signs.push(kind)
      seen.isOpen = true
    },
    closeSign: () => (seen.isOpen = false),
    reply: () => reply,
    onNoticed: () => seen.noticed++,
  }
  const stage = new Stage(buddy)
  const end = vi.fn()
  return {
    buddy,
    stage,
    seen,
    reply,
    end,
    start: (scene: (host: HatHost) => Scene) => void stage.play(scene(host)).then(end),
    clickHat: () => buddy.stageFront.querySelector('.area')!.dispatchEvent(new Event('click')),
    leftovers: () => buddy.stageFront.children.length + buddy.stageBehind.children.length,
  }
}

async function waitFor(isTrue: () => boolean) {
  let time = 0
  for (; time < LONGEST && !isTrue(); time += 100) await vi.advanceTimersByTimeAsync(100)
  return time
}

async function expectAtHome({ buddy, leftovers, seen }: ReturnType<typeof open>) {
  await vi.advanceTimersByTimeAsync(4000)
  expect({ x: buddy.x, mood: buddy.mood, left: leftovers(), isOpen: seen.isOpen }).toEqual({
    x: 0,
    mood: 'calm',
    left: 0,
    isOpen: false,
  })
  expect(vi.getTimerCount()).toBe(0)
}

describe.each(['sheet', 'creature'] as const)('o chapéu, na versão %s', (version) => {
  it('sem clique, acaba sozinho e não mostra placa nenhuma', async () => {
    const opened = open(version)
    opened.start(busking)
    await waitFor(() => !!opened.end.mock.calls.length)
    expect(opened.end).toHaveBeenCalledWith(true)
    expect(opened.seen).toMatchObject({ signs: [], noticed: 1 })
    await expectAtHome(opened)
  })

  it('com um clique, o coelho mostra o convite; aceito, a cena acaba ali', async () => {
    const opened = open(version)
    opened.start(busking)
    await vi.advanceTimersByTimeAsync(7000)
    opened.clickHat()
    await waitFor(() => opened.seen.isOpen)
    expect(opened.seen.signs).toEqual(['invite'])
    opened.reply.answer = 'yes'
    expect(await waitFor(() => !!opened.end.mock.calls.length)).toBeLessThan(1500)
    await expectAtHome(opened)
  })

  it('na volta, o coelho come a cenoura e agradece, mesmo com o mouse esquecido em cima da placa', async () => {
    const opened = open(version)
    opened.reply.isReading = true
    opened.start(thanking)
    await waitFor(() => !!opened.end.mock.calls.length)
    expect(opened.seen.signs).toEqual(['thanks'])
    await expectAtHome(opened)
  })
})

describe('o convite', () => {
  it('no movimento suave, a quem pede, a cena vai até o fim', async () => {
    const opened = open('creature', 400, true)
    opened.start(busking)
    await vi.advanceTimersByTimeAsync(7000)
    opened.clickHat()
    await waitFor(() => opened.seen.isOpen)
    expect(opened.seen.signs).toEqual(['invite'])
    opened.reply.answer = 'no'
    await waitFor(() => !!opened.end.mock.calls.length)
    await expectAtHome(opened)
  })

  it('sem resposta, a placa desce sozinha; com alguém lendo, ela espera', async () => {
    const opened = open()
    opened.start(busking)
    await vi.advanceTimersByTimeAsync(5000)
    opened.clickHat()
    await waitFor(() => opened.seen.isOpen)
    opened.reply.isReading = true
    await vi.advanceTimersByTimeAsync(30_000)
    expect(opened.seen.isOpen).toBe(true)
    opened.reply.isReading = false
    await vi.advanceTimersByTimeAsync(4000)
    expect(opened.seen.isOpen).toBe(false)
    await waitFor(() => !!opened.end.mock.calls.length)
    await expectAtHome(opened)
  })

  it('quem chega e já escreve não viu nada: o chapéu pode voltar outro dia', async () => {
    const opened = open()
    opened.start(busking)
    await vi.advanceTimersByTimeAsync(2000)
    opened.stage.stop()
    expect(opened.seen.noticed).toBe(0)
    await expectAtHome(opened)
  })

  it('parado em qualquer ponto, não deixa nada para trás', async () => {
    for (const time of [300, 1700, 4300, 6100, 8800, 13_000]) {
      const opened = open()
      opened.start(busking)
      await vi.advanceTimersByTimeAsync(time)
      if (time === 8800) opened.clickHat()
      await vi.advanceTimersByTimeAsync(1800)
      opened.stage.stop()
      await vi.advanceTimersByTimeAsync(50)
      expect(opened.end).toHaveBeenCalledWith(false)
      await expectAtHome(opened)
    }
  })

  it('perto do fim da barra, o chapéu fica onde ainda há barra', async () => {
    const place = async (room: number) => {
      const opened = open('creature', room)
      opened.start(busking)
      await vi.advanceTimersByTimeAsync(3000)
      const [, x] = opened.buddy.stageFront
        .querySelector('.area')!
        .parentElement!.getAttribute('transform')!
        .match(/translate\((\S+)/)!
      opened.stage.stop()
      return Number(x)
    }
    expect(await place(400)).toBe(156)
    expect(await place(180)).toBe(124)
  })
})
