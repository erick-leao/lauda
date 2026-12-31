/** a folha do logo com um rosto, ou um bichinho com orelhas de canto de página */
export type MascotVersion = 'sheet' | 'creature'
export type MascotSize = 'small' | 'medium' | 'large'
export type MascotMovement = 'full' | 'calm'

/** onde ele fica: na barra de formatação, no pé da lista de arquivos ou em qualquer ponto da janela */
export type MascotSpot =
  /** a distância até a direita da barra */
  | { place: 'bar'; right: number }
  | { place: 'list' }
  /** a parte da largura e da altura da janela */
  | { place: 'loose'; x: number; y: number }

export interface MascotSettings {
  isVisible: boolean
  version: MascotVersion
  size: MascotSize
  spot: MascotSpot
  /** sem escolha, vale o ajuste de animação do sistema */
  movement?: MascotMovement
  canTalk: boolean
  /** de vez em quando, mostra o chapéu, que leva à página de apoio */
  canInvite: boolean
}
