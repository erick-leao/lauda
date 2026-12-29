// O caminho entre a página e a extensão, quando o Lauda roda dentro do VS Code. Do outro lado está vscode/src/session.ts.
import type { HostEvent, HostEvents, HostReply, PageRequest, PageSetup } from './messages'

interface VsCodeApi {
  postMessage: (message: PageRequest) => void
}

/** só existe numa página aberta pelo VS Code, e só pode ser pedido uma vez */
const api = (globalThis as { acquireVsCodeApi?: () => VsCodeApi }).acquireVsCodeApi?.() ?? null

export const isVsCode = api !== null

export const setup: PageSetup | null = isVsCode
  ? JSON.parse(document.querySelector<HTMLMetaElement>('meta[name=lauda]')!.content)
  : null

const waiting = new Map<number, { resolve: (result: unknown) => void; reject: (error: unknown) => void }>()
const handlers: { [K in keyof HostEvents]?: (value: HostEvents[K]) => void } = {}
let lastId = 0

/** pede algo à extensão; a recusa chega como texto, igual à do programa em Rust */
export function request<T>(command: string, args: Record<string, unknown> = {}): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const id = ++lastId
    waiting.set(id, { resolve: resolve as (result: unknown) => void, reject })
    api!.postMessage({ id, command, args })
  })
}

export function onHostEvent<K extends keyof HostEvents>(name: K, handler: (value: HostEvents[K]) => void) {
  handlers[name] = handler as (typeof handlers)[K]
}

if (isVsCode)
  window.addEventListener('message', ({ data }: MessageEvent<HostReply | HostEvent>) => {
    if ('event' in data) {
      ;(handlers[data.event] as ((value: unknown) => void) | undefined)?.(data.value)
      return
    }
    const request = waiting.get(data.id)
    waiting.delete(data.id)
    if (data.error === undefined) request?.resolve(data.result)
    else request?.reject(data.error)
  })
