<script setup lang="ts">
import { onMounted, onUnmounted, useTemplateRef, watch } from 'vue'
import L from 'leaflet'
import { useAirportsStore } from '@/stores/airports'
import { useGameStore } from '@/stores/game'

const game = useGameStore()
const airports = useAirportsStore()
const el = useTemplateRef<HTMLDivElement>('el')
let map: L.Map | null = null

/** Round marker with a label, drawn with CSS (no image assets needed). */
function labelIcon(text: string, isAnswer = false) {
  return L.divIcon({
    className: '',
    html: `<span class="map-pin ${isAnswer ? 'map-pin--answer' : ''}">${text}</span>`,
    iconSize: isAnswer ? [28, 28] : [22, 22],
  })
}

function init() {
  const answer = game.answer
  if (map || !el.value || !answer) return

  map = L.map(el.value, { scrollWheelZoom: false })
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap',
    maxZoom: 18,
  }).addTo(map)

  const target: L.LatLngTuple = [answer.lat, answer.lon]
  const points: L.LatLngTuple[] = [target]

  game.guesses.forEach((g, i) => {
    const a = airports.find(g.iata)
    if (!a || a.iata === answer.iata) return
    const pos: L.LatLngTuple = [a.lat, a.lon]
    points.push(pos)
    L.marker(pos, { icon: labelIcon(String(i + 1)) }).addTo(map!)
    L.polyline([pos, target], { color: '#171717', weight: 1.5, dashArray: '4 4' }).addTo(map!)
  })

  L.marker(target, { icon: labelIcon('', true) }).bindTooltip(answer.iata, { permanent: true, direction: 'right' }).addTo(map)
  map.fitBounds(L.latLngBounds(points), { padding: [30, 30], maxZoom: 6 })
}

onMounted(init)
// Airport data may still be loading when a finished game is restored.
watch(() => game.answer, init)
onUnmounted(() => map?.remove())
</script>

<template>
  <div ref="el" class="h-56 w-full rounded-md border border-neutral-300 md:h-[220px]" />
</template>

<style>
.map-pin {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  border: 1.5px solid #171717;
  border-radius: 9999px;
  background: #fff;
  font: 600 11px/1 var(--font-sans);
}
.map-pin--answer {
  border-color: var(--color-primary);
  background: var(--color-primary);
}
</style>
