// A janela não tem a moldura do sistema: o nosso topo serve para arrastar, e o Mac avisa quando ocupa a tela toda.
import { hasModifier, isMac } from '@/config/platform'
import { isDesktop } from '@/services/native/client'
import { appWindow } from '@/services/native/window'

const HEADER_HEIGHT = 52
const CONTROLS = 'button,input,textarea,a,label,[role=menu],[role=dialog]:not(.home),.pop,.doc'

function isDragArea(e: MouseEvent) {
  const target = e.target as Element
  if (!target.closest('header,.home,.lado') || target.closest(CONTROLS)) return false
  return !target.closest('.home') || e.clientY <= HEADER_HEIGHT
}

function followFullscreen() {
  const update = async () => document.documentElement.classList.toggle('cheia', await appWindow.isFullscreen())
  // a janela só diz que saiu da tela cheia depois da animação
  window.addEventListener('resize', () => [0, 400, 1200].forEach((delay) => setTimeout(update, delay)))
  update()
}

if (isDesktop) {
  window.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || !isDragArea(e)) return
    e.preventDefault()
    if (e.detail === 2) appWindow.toggleMaximize()
    else appWindow.startDragging()
  })
  // recarregar a página perderia o que está na tela
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'F5' || (hasModifier(e) && e.key.toLowerCase() === 'r')) e.preventDefault()
    },
    { capture: true },
  )
  if (isMac) followFullscreen()
}
