// Os elementos em que o editor trabalha. O texto do documento é HTML que o navegador deixa editar, e não
// um componente: por isso o editor mexe direto neles.
import { shallowRef, type ShallowRef } from 'vue'

export interface EditorSurface {
  /** o documento no modo Visual, que a pessoa edita */
  visual: ShallowRef<HTMLElement | null>
  /** a coluna do texto; as ferramentas que flutuam são posicionadas a partir dela */
  page: ShallowRef<HTMLElement | null>
  visualScroller: ShallowRef<HTMLElement | null>
  /** o campo do modo Código e, atrás dele, o mesmo texto colorido */
  source: ShallowRef<HTMLTextAreaElement | null>
  sourceColors: ShallowRef<HTMLElement | null>
  sourceScroller: ShallowRef<HTMLElement | null>
  toolbar: ShallowRef<HTMLElement | null>
}

export const useEditorSurface = (): EditorSurface => ({
  visual: shallowRef(null),
  page: shallowRef(null),
  visualScroller: shallowRef(null),
  source: shallowRef(null),
  sourceColors: shallowRef(null),
  sourceScroller: shallowRef(null),
  toolbar: shallowRef(null),
})
