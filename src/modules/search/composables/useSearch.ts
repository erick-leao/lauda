import { computed, ref, watch } from 'vue'
import { useDocumentsStore } from '@/modules/workspace'
import { breadcrumb } from '@/utils/path'
import { search, type SearchHit } from '../services/search.service'

export function useSearch() {
  const documents = useDocumentsStore()
  const query = ref('')
  const selected = ref(0)

  const hits = computed(() =>
    search(documents.documents, query.value, {
      nameOf: documents.nameOf,
      whereOf: (path) => breadcrumb(documents.folderOf(path)) || documents.folderName,
    }),
  )
  watch(query, () => {
    selected.value = 0
  })

  function move(by: number) {
    const count = hits.value.length
    if (count) selected.value = (selected.value + by + count) % count
  }

  const open = (hit: SearchHit | undefined) => {
    if (hit) documents.open(hit.path, { line: hit.line })
  }
  const openSelected = () => open(hits.value[selected.value])

  return { query, hits, selected, move, open, openSelected }
}
