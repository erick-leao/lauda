import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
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
})
