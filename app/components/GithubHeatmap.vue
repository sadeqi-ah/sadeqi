<script setup lang="ts">
/**
 * The last year of GitHub activity as a contribution grid (server/api/
 * contributions). Fetched on the client so a prerendered home page never
 * shows a stale year; the space is reserved so nothing jumps when it lands.
 * Hovering a day shows its count in the caption.
 */
import type { ContributionDay } from '~~/server/api/contributions.get'

const { data } = useFetch('/api/contributions', { server: false, lazy: true })

const hovered = ref<ContributionDay | null>(null)

// a full year on wide screens; on a phone the last six months, so the cells
// stay big enough to see instead of the grid scrolling sideways
const narrow = useMediaQuery('(max-width: 520px)')
const weeks = computed(() => {
  const all = data.value?.weeks ?? []
  return narrow.value ? all.slice(-26) : all
})

const fmt = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

const caption = computed(() => {
  const d = hovered.value
  if (d) return `${d.count || 'No'} contribution${d.count === 1 ? '' : 's'} · ${fmt(d.date)}`
  return data.value ? `${data.value.total.toLocaleString('en')} contributions in the last year` : 'Loading activity…'
})

// month labels: one above the first week that starts a new month
const months = computed(() => {
  const out: { col: number, label: string }[] = []
  let last = -1
  weeks.value.forEach((week, col) => {
    const first = week.find(Boolean)
    if (!first) return
    const m = Number(first.date.slice(5, 7)) - 1
    if (m !== last) {
      last = m
      out.push({ col, label: new Date(Date.UTC(2000, m, 1)).toLocaleString('en', { month: 'short', timeZone: 'UTC' }) })
    }
  })
  // a partial first month would print on top of the next one
  if (out.length > 1 && out[1]!.col - out[0]!.col < 3) out.shift()
  return out
})
</script>

<template>
  <div v-reveal class="heatmap" :style="{ '--weeks': weeks.length || (narrow ? 26 : 53) }">
    <div class="months" aria-hidden="true">
      <span v-for="m in months" :key="m.col" :style="{ gridColumn: m.col + 1 }">{{ m.label }}</span>
    </div>
    <div class="grid" :class="{ ready: !!data }" role="img" :aria-label="caption" @mouseleave="hovered = null">
      <template v-for="(week, w) in weeks" :key="week.find(Boolean)?.date ?? w">
        <span
          v-for="(day, d) in week"
          :key="d"
          class="day"
          :class="day ? `l${day.level}` : 'empty'"
          :style="{ '--w': w, gridColumn: w + 1, gridRow: d + 1 }"
          :title="day ? `${day.count} on ${fmt(day.date)}` : undefined"
          @mouseenter="hovered = day"
        />
      </template>
    </div>
    <div class="foot">
      <span class="caption">{{ caption }}</span>
      <span class="legend" aria-hidden="true">
        less
        <span v-for="l in 5" :key="l" class="day" :class="`l${l - 1}`" />
        more
      </span>
    </div>
  </div>
</template>

<style scoped>
.heatmap {
  --gap: 2px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px 16px 12px;
  border: 1px dashed var(--border);
  border-radius: 12px;
}
/* the grid is fluid: N equal columns of square cells always fill the card
   exactly, so it never overflows into a scrollbar */
.months,
.grid {
  display: grid;
  grid-template-columns: repeat(var(--weeks), minmax(0, 1fr));
  column-gap: var(--gap);
}
.months {
  height: 14px;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}
.months span { grid-row: 1; white-space: nowrap; }

.grid {
  grid-template-rows: repeat(7, auto);
  row-gap: var(--gap);
}
/* hold the grid's height until the data lands, so nothing below jumps */
.grid:not(.ready) { aspect-ratio: var(--weeks) / 7; }

.day {
  display: block;
  aspect-ratio: 1;
  border-radius: 2px;
  background: var(--surface);
}
.day.empty { visibility: hidden; }
.day.l1 { background: color-mix(in srgb, var(--success) 28%, var(--surface)); }
.day.l2 { background: color-mix(in srgb, var(--success) 52%, var(--surface)); }
.day.l3 { background: color-mix(in srgb, var(--success) 76%, var(--surface)); }
.day.l4 { background: var(--success); }

/* Cells pop in week by week, left to right. The stagger is an animation,
   not a transition delay: a delay on the transition would also hold back the
   shrink after a hover (up to ~0.6s on the last weeks). `backwards` fill
   only covers the wait before each cell starts, so once it has played the
   hover transition owns the transform again. */
.grid .day { opacity: 0; transition: transform 0.2s var(--ease-out); }
.heatmap[data-revealed] .grid.ready .day {
  opacity: 1;
  animation: pop 0.45s var(--ease-spring) calc(var(--w) * 12ms) backwards;
}
.heatmap[data-revealed] .grid.ready .day:hover {
  transform: scale(1.6);
  transition-duration: 0.12s;
  position: relative;
  z-index: 1;
  box-shadow: 0 0 0 1px var(--bg);
}
@keyframes pop {
  from { transform: scale(0.2); opacity: 0; }
}

.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--muted);
}
.caption { font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.legend { display: inline-flex; align-items: center; gap: 3px; flex-shrink: 0; }
.legend .day { width: 8px; }

@media (prefers-reduced-motion: reduce) {
  .grid .day, .heatmap[data-revealed] .grid.ready .day { animation: none; opacity: 1; }
}
@media (max-width: 520px) {
  .heatmap { padding: 12px; --gap: 3px; }
}
</style>
