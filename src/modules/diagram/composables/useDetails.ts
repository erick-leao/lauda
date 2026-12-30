// C4: o que um objeto, um grupo ou uma ligação diz de si, além do nome.
import { reactive } from 'vue'
import { t } from '@/config/i18n'
import { hasDescription, hasTechnology } from '@/modules/mermaid'
import { useDiagramParts } from './useDiagramEditor'

interface Field {
  key: 'text' | 'technology' | 'description'
  name: string
  hint: string
  rows: number
  value: string
}

export function useDetails() {
  const { actions } = useDiagramParts()
  const { node, group, edge } = actions
  const target = node.value ?? group.value ?? edge.value
  const { technology = '', description = '' } = target ?? {}
  const shape = node.value?.shape ?? group.value?.shape ?? ''
  const text = node.value?.text ?? group.value?.title ?? edge.value?.label ?? ''

  const fields = reactive<Field[]>([
    { key: 'text', name: edge.value ? t('O que faz') : t('Nome'), hint: t('Usa'), rows: 1, value: text },
  ])
  if (edge.value)
    fields.push({ key: 'technology', name: t('Tecnologia'), hint: t('Como HTTPS ou JSON'), rows: 1, value: technology })
  else {
    if (hasTechnology(shape)) {
      const name = group.value ? t('Tipo') : t('Tecnologia')
      const hint = group.value ? t('Como Kubernetes ou Navegador') : t('Como Go ou PostgreSQL')
      fields.push({ key: 'technology', name, hint, rows: 1, value: technology })
    }
    if (hasDescription(shape))
      fields.push({
        key: 'description',
        name: t('Descrição'),
        hint: t('Para que serve, em uma frase'),
        rows: 3,
        value: description,
      })
  }

  function save() {
    const typed = Object.fromEntries(fields.map(({ key, value }) => [key, value.trim()]))
    // um objeto não fica sem nome; uma ligação pode ficar sem texto
    if (!typed.text && !edge.value) typed.text = text
    actions.setDetails({ text, technology, description, ...typed })
  }

  return { fields, save }
}
