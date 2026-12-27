<script setup lang="ts">
defineProps<{ title?: string }>()
</script>

<template>
  <section class="rounded-lg border border-neutral-300 bg-white p-4">
    <header v-if="title || $slots.actions" class="mb-3 flex items-center gap-2">
      <h2 class="flex-1 text-xs font-medium tracking-widest text-neutral-500 uppercase">{{ title }}</h2>
      <slot name="actions" />
    </header>
    <slot />
  </section>
</template>
