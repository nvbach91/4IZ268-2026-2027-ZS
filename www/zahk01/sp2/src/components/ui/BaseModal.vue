<script setup lang="ts">
import { onMounted, onUnmounted, useTemplateRef } from 'vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faXmark } from '@fortawesome/free-solid-svg-icons'
import BaseButton from './BaseButton.vue'

defineProps<{ title: string }>()
const emit = defineEmits<{ close: [] }>()

const dialog = useTemplateRef<HTMLElement>('dialog')

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('close')
}

onMounted(() => {
  document.addEventListener('keydown', onKeydown)
  dialog.value?.focus()
})
onUnmounted(() => document.removeEventListener('keydown', onKeydown))
// TODO: trap focus inside the dialog
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[1000] flex items-center justify-center bg-black/40 p-4" @click.self="emit('close')">
      <div
        ref="dialog"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
        tabindex="-1"
        class="max-h-full w-full max-w-[480px] overflow-y-auto rounded-xl bg-white p-6 shadow-xl outline-none sm:p-7"
      >
        <header class="mb-5 flex items-center">
          <h2 class="flex-1 text-xl font-bold">{{ title }}</h2>
          <BaseButton variant="icon" aria-label="Close" @click="emit('close')">
            <FontAwesomeIcon :icon="faXmark" />
          </BaseButton>
        </header>
        <slot />
      </div>
    </div>
  </Teleport>
</template>
