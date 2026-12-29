// O que a página do Lauda e a extensão do VS Code (vscode/src) dizem uma à outra. As duas usam este arquivo.

/** o que a página já precisa saber ao abrir; a extensão escreve isto no HTML */
export interface PageSetup {
  /** o idioma pedido: o do VS Code, como "pt-br", ou o escolhido nos ajustes */
  language: string
  /** o que o Lauda lembra entre uma vez e outra */
  preferences: Record<string, unknown>
  /** o caminho do documento, a partir da pasta */
  path: string
  /** o endereço da pasta na página, para as imagens */
  root: string
  /** o título onde parar, quando um link trouxe a pessoa */
  anchor?: string
}

/** um documento, com os mesmos nomes que o programa em Rust usa */
export interface HostDocument {
  p: string
  m: string
  mt: string
  ro: boolean
}

/** a página pede e a extensão responde a cada pedido, com o resultado ou com o motivo da recusa */
export interface PageRequest {
  id: number
  command: string
  args: Record<string, unknown>
}
export interface HostReply {
  id: number
  result?: unknown
  error?: string
}

/** o que a extensão avisa sem ninguém pedir */
export interface HostEvents {
  /** o texto mudou fora desta página: desfazer, outro editor, outro programa */
  mudou: HostDocument
  /** se o que está no VS Code é o que está no disco */
  salvo: boolean
  /** algum outro documento da pasta apareceu, mudou ou sumiu */
  arquivos: null
  /** o VS Code vai salvar: a página entrega o que ainda não mandou e responde com o comando "entregue" */
  entregar: null
  /** ir até um título deste documento */
  ir: string
}
export type HostEvent = { [K in keyof HostEvents]: { event: K; value: HostEvents[K] } }[keyof HostEvents]
