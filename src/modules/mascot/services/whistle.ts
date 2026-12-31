// O Laudinho no canto das configurações: assobia, balança e aponta para o botão ao lado, até a janela fechar.
import type { Point } from '../types/mascot.types'
import type { Scene } from './stage'

const NOTES = ['♪', '♫', '♪', '♩', '♫', '♬']

/** onPoke avisa cada cutucada que ele dá no botão */
export const whistle = ([x, y]: Point, onPoke: () => void): Scene => ({
  async play(show) {
    const { buddy } = show
    await show.wait(500)
    for (;;) {
      // disfarça, olhando para o alto
      buddy.gaze(-0.5, -0.7)
      buddy.feel('surprise')
      for (let beat = 0; beat < 6; beat++) {
        const side = beat % 2 ? 1 : -1
        show.music(NOTES[beat], [74, 34], [84 + (beat % 3) * 26, -30], 40)
        await show.tween(430, (_, time) => {
          buddy.to.slant = Math.sin(time * Math.PI) * side * 0.12
          buddy.wake()
        })
        if (beat % 2) buddy.hop(0.3)
      }
      buddy.to.slant = 0
      // e aponta, como quem não quer nada
      buddy.feel('calm')
      buddy.gaze(0.9, 0.1)
      for (let i = 0; i < 3; i++) {
        buddy.reach(null, [x - 24, y])
        await show.wait(i ? 170 : 300)
        buddy.reach(null, [x, y])
        await show.wait(90)
        onPoke()
        await show.wait(190)
      }
      buddy.gaze(0, 0)
      buddy.smile(1500)
      await show.wait(1500)
      buddy.reach()
      await show.wait(900)
    }
  },
})
