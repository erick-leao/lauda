/** uma recusa; a página recebe só o texto, como do programa em Rust, e o traduz */
export class CommandError extends Error {}

/** o documento não é mais o que a página viu por último */
export const CHANGED = new CommandError('mudou')
export const EXISTS = new CommandError('existe')

export const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error))
