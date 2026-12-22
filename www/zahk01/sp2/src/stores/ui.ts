import { defineStore } from 'pinia'
import { ref } from 'vue'

export type ModalId = 'help' | 'stats'

export const useUiStore = defineStore('ui', () => {
  const openModal = ref<ModalId | null>(null)

  function open(id: ModalId) {
    openModal.value = id
  }

  function close() {
    openModal.value = null
  }

  return { openModal, open, close }
})
