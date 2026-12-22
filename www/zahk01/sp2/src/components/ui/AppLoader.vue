<script setup lang="ts">
withDefaults(defineProps<{ label?: string }>(), { label: 'Loading…' })
</script>

<template>
  <div class="flex items-center justify-center gap-3 py-10" role="status">
    <span class="size-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
    <span class="text-sm">{{ label }}</span>
  </div>
</template>
