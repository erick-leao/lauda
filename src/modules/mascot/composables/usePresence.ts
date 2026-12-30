// O que o Laudinho está fazendo, para as partes dele combinarem entre si.
import { reactive } from 'vue'

export const usePresence = () =>
  reactive({
    /** já apareceu: enquanto não, fica escondido atrás da barra */
    isReady: false,
    /** a pessoa está rolando o texto: ele se abaixa para não atrapalhar */
    isReading: false,
    isTyping: false,
    isAsleep: false,
    isPerforming: false,
    isHeld: false,
  })
export type Presence = ReturnType<typeof usePresence>
