<script setup lang="ts">
import BaseButton from './BaseButton.vue'

defineProps<{ message: string; retry?: boolean }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="flex flex-col items-center gap-3 py-10 text-center" role="alert">
    <p class="text-sm">{{ message }}</p>
    <BaseButton v-if="retry" @click="$emit('retry')">Try again</BaseButton>
  </div>
</template>
