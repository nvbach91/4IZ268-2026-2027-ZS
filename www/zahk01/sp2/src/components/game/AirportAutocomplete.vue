<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAirportsStore } from '@/stores/airports'
import type { Airport } from '@/types'

/**
 * Text input with a Fuse.js suggestion list.
 * v-model = the text typed; emits `select` with the chosen airport.
 */
const query = defineModel<string>({ required: true })
defineProps<{ disabled?: boolean }>()
const emit = defineEmits<{ select: [airport: Airport] }>()

const airports = useAirportsStore()
const open = ref(false)
const active = ref(0)

const suggestions = computed(() => airports.search(query.value))

function choose(airport: Airport) {
  query.value = `${airport.name} (${airport.iata})`
  open.value = false
  emit('select', airport)
}

function onKeydown(e: KeyboardEvent) {
  if (!open.value || !suggestions.value.length) return
  if (e.key === 'ArrowDown') active.value = (active.value + 1) % suggestions.value.length
  else if (e.key === 'ArrowUp') active.value = (active.value - 1 + suggestions.value.length) % suggestions.value.length
  else if (e.key === 'Enter') choose(suggestions.value[active.value]!)
  else if (e.key === 'Escape') open.value = false
  else return
  e.preventDefault()
}
</script>

<template>
  <div class="relative flex-1">
    <input
      v-model="query"
      type="text"
      role="combobox"
      autocomplete="off"
      aria-autocomplete="list"
      :aria-expanded="open && suggestions.length > 0"
      aria-controls="airport-suggestions"
      placeholder="Airport, city or IATA code"
      :disabled="disabled"
      class="h-10 w-full rounded-md border border-neutral-900 px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
      @input="(open = true), (active = 0)"
      @keydown="onKeydown"
      @blur="open = false"
    />
    <ul
      v-if="open && suggestions.length"
      id="airport-suggestions"
      role="listbox"
      class="absolute z-10 mt-1 w-full overflow-hidden rounded-md border border-neutral-300 bg-white shadow-lg"
    >
      <li
        v-for="(a, i) in suggestions"
        :key="a.iata"
        role="option"
        :aria-selected="i === active"
        class="cursor-pointer px-3 py-2 text-sm"
        :class="i === active ? 'bg-neutral-100' : ''"
        @mousedown.prevent="choose(a)"
        @mouseenter="active = i"
      >
        <span class="font-mono font-bold">{{ a.iata }}</span> · {{ a.name }}
        <span class="text-neutral-500">– {{ a.city }}</span>
      </li>
    </ul>
  </div>
</template>
