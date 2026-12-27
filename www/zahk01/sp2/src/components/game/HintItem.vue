<script setup lang="ts">
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faCheck, faLock } from '@fortawesome/free-solid-svg-icons'

defineProps<{ label: string; unlocked: boolean; afterGuess: number }>()
</script>

<template>
  <li
    class="rounded-md border px-3 py-2 text-sm"
    :class="unlocked ? 'border-neutral-900' : 'border-dashed border-neutral-300 text-neutral-400'"
  >
    <div class="flex items-center gap-2">
      <FontAwesomeIcon :icon="unlocked ? faCheck : faLock" class="w-3.5" />
      <span class="flex-1 font-medium">{{ label }}</span>
      <span class="text-xs text-neutral-400">{{ unlocked ? 'unlocked' : `after guess ${afterGuess}` }}</span>
    </div>
    <!-- Hint content -->
    <div v-if="unlocked && $slots.default" class="mt-1.5 text-neutral-700">
      <slot />
    </div>
  </li>
</template>
