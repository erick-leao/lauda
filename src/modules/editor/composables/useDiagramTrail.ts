// Ir de um diagrama a outro pelos links dos objetos, com o caminho de volta.
import { computed, watch } from 'vue'
import { t } from '@/config/i18n'
import { isVsCode } from '@/config/platform'
import { useDocumentsStore, useFollowLink } from '@/modules/workspace'
import { useAppStore, type DiagramPlace } from '@/stores/app.store'
import { slug } from '@/utils/text'
import { isExternal } from '@/utils/url'
import { appendDiagram, diagramAt, diagramHeadingsOf } from '../services/diagram-places'
import { replaceDiagramSource } from '../services/source-fences'
import { useEditorStore } from '../stores/editor.store'

/** um diagrama novo, que mostra por dentro um objeto do que está aberto */
interface NewDetail {
  title: string
  source: string
  /** o diagrama aberto, com o objeto apontando para o endereço do novo */
  linkedBy: (url: string) => string
}

const isSame = (one: DiagramPlace, other: DiagramPlace) => one.path === other.path && one.index === other.index

export function useDiagramTrail() {
  const app = useAppStore()
  const documents = useDocumentsStore()
  const editor = useEditorStore()
  const openLink = useFollowLink()

  const contentOf = (path: string) => documents.documents.find((document) => document.path === path)?.content ?? ''
  /** um diagrama se chama como a parte do documento em que está */
  const nameOf = ({ path, index }: DiagramPlace) => diagramHeadingsOf(contentOf(path))[index] ?? documents.nameOf(path)

  const diagram = computed(() => {
    const current = app.openDiagram
    if (!current) return null
    const { id, path, source, canEdit, trail } = current
    return {
      // cada passo do caminho tem o próprio editor
      key: id,
      source,
      canEdit,
      // fora de um caminho, o nome é o do documento
      name: trail.length ? nameOf(current) : documents.nameOf(path),
      trail: trail.map(nameOf),
    }
  })

  /** para onde um objeto pode levar: as outras partes deste documento com um diagrama e os outros documentos */
  const targets = computed(() => {
    const headings = diagramHeadingsOf(documents.content)
    const here = headings.filter((heading, index) => heading && index !== app.openDiagram?.index)
    return [
      ...[...new Set(here)].map((name) => ({ name: name!, detail: t('neste documento'), url: '#' + slug(name!) })),
      ...documents.linkTargets,
    ]
  })

  /** o diagrama que está no lugar que o link aponta; o VS Code abre outro documento em outra aba */
  function placeAt(url: string): (DiagramPlace & { anchor?: string }) | null {
    const found = isExternal(url) ? null : documents.resolve({ url })
    if (!found || (isVsCode && found.path !== documents.path)) return null
    const index = diagramAt(contentOf(found.path), found.anchor)
    return index < 0 ? null : { ...found, index }
  }

  function followLink(url: string, canEdit: boolean) {
    const current = app.openDiagram!
    const place = placeAt(url)
    if (!place || isSame(place, current)) {
      // um site abre no navegador; para outro lugar, o diagrama sai da frente
      if (!isExternal(url)) app.openDiagram = null
      openLink({ url })
      return
    }
    // voltar por um link a um diagrama do caminho não o faz crescer
    const passed = [...current.trail, { path: current.path, index: current.index }]
    const at = passed.findIndex((other) => isSame(other, place))
    documents.open(place.path, { anchor: place.anchor })
    editor.openDiagram(place.index, { canEdit, trail: at < 0 ? passed : passed.slice(0, at) })
  }

  function goBack(level: number, canEdit: boolean) {
    const { trail } = app.openDiagram!
    const place = trail[level]
    if (place.path !== documents.path) {
      if (documents.history[documents.historyIndex - 1] === place.path) documents.step(-1)
      else documents.open(place.path)
    }
    app.openDiagram = null
    editor.openDiagram(place.index, { canEdit, trail: trail.slice(0, level) })
  }

  /** o diagrama novo e o link até ele são uma mudança só */
  function addDetail({ title, source, linkedBy }: NewDetail) {
    const { index } = app.openDiagram!
    const added = appendDiagram(documents.content, title, source)
    const content = replaceDiagramSource(added.content, index, linkedBy(added.url))
    editor.save(content, { isStep: true })
    // um arquivo só para leitura fica como estava
    if (documents.content === content) followLink(added.url, true)
  }

  // o documento saiu da frente, como um arquivo apagado em outro programa: não há mais onde guardar o diagrama
  watch(
    () => documents.path,
    (path) => {
      if (app.openDiagram && app.openDiagram.path !== path) app.openDiagram = null
    },
  )

  function closeDiagram() {
    app.openDiagram = null
  }

  return { diagram, targets, followLink, goBack, addDetail, closeDiagram }
}
