import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { preferences } from '@/services/storage/preferences'
import { useAppStore } from '@/stores/app.store'
import { useMascotStore } from './mascot.store'

/** o app aberto de novo */
function open() {
  setActivePinia(createPinia())
  return useMascotStore()
}

beforeEach(() => {
  localStorage.setItem('lauda', JSON.stringify({ idioma: 'pt' }))
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
})

describe('as escolhas sobre o Laudinho', () => {
  it('sem escolha, ele aparece na barra e se mexe', () => {
    const mascot = open()
    expect(mascot.settings).toMatchObject({ isVisible: true, canTalk: true })
    expect([mascot.place, mascot.movement]).toEqual(['bar', 'full'])
  })

  it('o que a pessoa escolhe fica lembrado, sem mexer nas outras preferências', async () => {
    const mascot = open()
    Object.assign(mascot.settings, { version: 'sheet', size: 'large', canTalk: false })
    mascot.place = 'list'
    await nextTick()
    expect(open().settings).toMatchObject({
      version: 'sheet',
      size: 'large',
      canTalk: false,
      spot: { place: 'list' },
    })
    expect(preferences.get('idioma')).toBe('pt')
  })

  it('com os efeitos de animação do sistema desligados, ele começa no suave, e a pessoa pode mudar', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    const mascot = open()
    expect(mascot.movement).toBe('calm')
    mascot.movement = 'full'
    await nextTick()
    expect(open().movement).toBe('full')
  })

  it('levado pela mão a outro ponto, escolher o lugar de novo o devolve ao começo', () => {
    const mascot = open()
    mascot.settings.spot = { place: 'loose', x: 0.2, y: 0.3 }
    mascot.place = 'bar'
    mascot.place = 'loose'
    expect(mascot.settings.spot).toEqual({ place: 'loose', x: 0.9, y: 0.86 })
  })

  it('pedir uma cena fecha as configurações', () => {
    const mascot = open()
    const app = useAppStore()
    app.isSettingsOpen = true
    mascot.showScene()
    expect([app.isSettingsOpen, mascot.sceneRequests]).toEqual([false, 1])
  })

  describe('o chapéu', () => {
    const DAY = 86_400_000
    const past = (days: number) => vi.setSystemTime(Date.now() + days * DAY)
    beforeEach(() => {
      vi.useFakeTimers()
    })
    afterEach(() => {
      vi.useRealTimers()
    })

    it('espera duas semanas e, depois de visto, três meses, mesmo com o app fechado', () => {
      expect(open().canShowHat()).toBe(false)
      past(15)
      expect(open().canShowHat()).toBe(true)
      open().noticeHat()
      expect(open().canShowHat()).toBe(false)
      past(89)
      expect(open().canShowHat()).toBe(false)
      past(2)
      expect(open().canShowHat()).toBe(true)
    })

    it('visto numa janela, não aparece na outra', () => {
      const [first, second] = [open(), open()]
      past(15)
      first.noticeHat()
      expect(second.canShowHat()).toBe(false)
    })

    it('desligado, ou no movimento suave, nunca aparece', () => {
      const mascot = open()
      past(400)
      mascot.settings.canInvite = false
      expect(mascot.canShowHat()).toBe(false)
      Object.assign(mascot.settings, { canInvite: true, movement: 'calm' })
      expect(mascot.canShowHat()).toBe(false)
      mascot.movement = 'full'
      expect(mascot.canShowHat()).toBe(true)
    })

    it('quem já tinha escolhas guardadas também pode desligá-lo', () => {
      const { canInvite: _, ...older } = open().settings
      preferences.set('laudinho', older as typeof older & { canInvite: boolean })
      expect(open().settings.canInvite).toBe(true)
    })
  })
})
