/** o que os comandos do navegador recusam; a interface recebe só o texto, como do programa em Rust */
export class CommandError extends Error {}

const outOfSpace = new CommandError('não há mais espaço neste navegador')

export function messageOf(error: unknown): string {
  if (error instanceof DOMException && error.name === 'QuotaExceededError') return outOfSpace.message
  return error instanceof Error ? error.message : String(error)
}
