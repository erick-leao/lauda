import { defineStore } from 'pinia'
import { ref } from 'vue'
import { preferences, type StoredRecent } from '@/services/storage/preferences'

const LIMIT = 12

/** o que foi aberto por último, do mais novo para o mais antigo */
export const useRecentsStore = defineStore('recents', () => {
  // outra janela do Lauda pode ter gravado também: antes de mudar a lista, vale a que está gravada
  const stored = () => preferences.get('rec') ?? []
  const list = ref<StoredRecent[]>(stored())

  function save(items: StoredRecent[]) {
    list.value = items
    preferences.set('rec', items)
  }
  function remember(item: StoredRecent) {
    save([item, ...stored().filter((other) => other.c !== item.c)].slice(0, LIMIT))
  }
  function forget(path: string) {
    save(stored().filter((item) => item.c !== path))
  }
  /** acerta cada item depois que arquivos mudaram de lugar; null tira da lista */
  function update(change: (item: StoredRecent) => StoredRecent | null) {
    save(stored().flatMap((item) => change(item) ?? []))
  }

  return { list, remember, forget, update }
})
