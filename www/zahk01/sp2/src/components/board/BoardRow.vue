<script setup lang="ts">
import type { Departure, DepartureStatus } from '@/types'

defineProps<{ departure: Departure }>()

const STATUS_LABEL: Record<DepartureStatus, string> = {
  departed: 'DEPARTED',
  delayed: 'DELAYED',
  boarding: 'BOARDING',
  'gate-open': 'GATE OPEN',
  'on-time': 'ON TIME',
  cancelled: 'CANCELLED',
  unknown: '—',
}
// TODO: decide if the flight-number prefix should be hidden until the "Airlines" hint unlocks
</script>

<template>
  <tr class="font-bold uppercase">
    <td class="py-1 md:py-1.5">{{ departure.time }}</td>
    <td class="py-1 md:py-1.5">{{ departure.flightNumber }}</td>
    <td class="truncate py-1 md:py-1.5">{{ departure.destination }}</td>
    <td
      class="py-1 text-right md:py-1.5"
      :class="{ 'text-neutral-500': departure.status === 'departed', 'text-amber-400': departure.status === 'delayed' }"
    >
      {{ STATUS_LABEL[departure.status] }}
    </td>
  </tr>
</template>
