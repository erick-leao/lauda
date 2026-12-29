// O único caminho entre a interface e o programa em Rust. Os serviços dos módulos passam por aqui.
// Na versão de navegador não há programa: os mesmos comandos funcionam sobre os cadernos guardados no navegador.
import { convertFileSrc, invoke as invokeProgram } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { imageUrl } from '@/services/browser/images'

export const isDesktop = '__TAURI_INTERNALS__' in window

export async function invoke<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  if (isDesktop) return invokeProgram<T>(command, args)
  const { run } = await import('@/services/browser/commands')
  return run(command, args) as Promise<T>
}

/** o endereço com que a página mostra um arquivo */
export const fileUrl = (path: string) => (isDesktop ? convertFileSrc(path) : imageUrl(path))

export const onNativeEvent = <T>(name: string, handler: (payload: T) => void) =>
  listen<T>(name, (event) => handler(event.payload))

/** abre um endereço no navegador ou no programa de e-mail da pessoa */
export async function openExternal(url: string) {
  if (isDesktop) await invokeProgram('plugin:opener|open_url', { url })
  else window.open(url, '_blank', 'noopener')
}
