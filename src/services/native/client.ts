// O único caminho entre a interface e o programa em Rust. Os serviços dos módulos passam por aqui.
import { convertFileSrc, invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'

/** num navegador, sem o programa, o Lauda abre só o caderno de exemplo */
export const isDesktop = '__TAURI_INTERNALS__' in window

export { invoke }

/** o endereço com que a página mostra um arquivo do computador */
export const fileUrl = (path: string) => convertFileSrc(path)

export const onNativeEvent = <T>(name: string, handler: (payload: T) => void) =>
  listen<T>(name, (event) => handler(event.payload))

/** abre um endereço no navegador ou no programa de e-mail da pessoa */
export async function openExternal(url: string) {
  if (isDesktop) await invoke('plugin:opener|open_url', { url })
  else window.open(url, '_blank', 'noopener')
}
