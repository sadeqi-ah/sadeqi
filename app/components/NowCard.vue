<script setup lang="ts">
interface NowItem { title: string, meta: string, progress: number, shipped?: string }
const props = defineProps<{ items: NowItem[] }>()

// Finished items stay for a week with a "shipped" badge, then drop off.
const SHIPPED_DAYS = 7
const DAY = 86_400_000

// The home page is prerendered, so the server's clock is the build time.
// Carry that timestamp in the payload so hydration renders the same list,
// then switch to the visitor's clock: anything that expired since the last
// build disappears without needing a redeploy.
const builtAt = useState('now-card-time', () => Date.now())
const now = ref(builtAt.value)
onMounted(() => { now.value = Date.now() })

function isVisible(item: NowItem) {
  if (!item.shipped) return true
  const at = Date.parse(item.shipped)
  return Number.isNaN(at) || now.value - at < SHIPPED_DAYS * DAY
}

// shipped ones first: they're the freshest news
const visible = computed(() => props.items
  .filter(isVisible)
  .sort((a, b) => Number(!!b.shipped) - Number(!!a.shipped)))
</script>

<template>
  <ul v-reveal class="card">
    <li v-for="(item, i) in visible" :key="item.title" class="item" :class="{ shipped: item.shipped }" data-marquee-host :style="{ '--i': i, '--target': item.progress }">
      <span v-if="item.shipped" class="check" aria-hidden="true">✓</span>
      <span v-else class="arrow">→</span>
      <MarqueeText class="title" :text="item.title" />
      <span class="meta">{{ item.meta }}</span>
      <span class="spacer" />
      <span v-if="item.shipped" class="badge">shipped</span>
      <template v-else>
        <span class="bar" role="progressbar" :aria-valuenow="item.progress" aria-valuemin="0" aria-valuemax="100" :aria-label="`${item.title} progress`">
          <span class="fill" />
        </span>
        <span class="pct" aria-hidden="true" />
      </template>
    </li>
  </ul>
</template>

<style scoped>
@property --num {
  syntax: '<integer>';
  initial-value: 0;
  inherits: false;
}
.card {
  list-style: none;
  margin: 0;
  padding: 6px 18px;
  border: 1px dashed var(--border);
  border-radius: 12px;
}
.item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid var(--border);
  line-height: normal;
}
.item:last-child { border-bottom: 0; }
.arrow { font-family: var(--font-mono); font-size: 12px; color: var(--accent); animation: nudge 1.8s var(--ease-in-out) infinite; }
@keyframes nudge { 50% { transform: translateX(3px); } }
.title { font-size: 15px; flex: 0 1 auto; min-width: 0; }
.meta { font-family: var(--font-mono); font-size: 12px; color: var(--muted); white-space: nowrap; flex-shrink: 0; }
.spacer { flex: 1 0 0; min-width: 0; }
.bar {
  position: relative;
  width: 64px;
  height: 4px;
  border-radius: 2px;
  background: var(--border);
  overflow: hidden;
  flex-shrink: 0;
}
.fill {
  position: absolute;
  inset: 0 auto 0 0;
  width: calc(var(--target) * 1%);
  border-radius: 2px;
  background: var(--text);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 1.2s var(--ease-out);
  transition-delay: calc(var(--i) * 120ms + 200ms);
}
.pct {
  --num: 0;
  width: 3ch;
  text-align: right;
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--muted);
  counter-reset: num var(--num);
  font-variant-numeric: tabular-nums;
  transition: --num 1.2s var(--ease-out);
  transition-delay: calc(var(--i) * 120ms + 200ms);
}
.pct::after { content: counter(num) '%'; }
.check { font-family: var(--font-mono); font-size: 12px; color: var(--accent); }
.shipped .title { color: var(--muted); }
.badge {
  font-family: var(--font-mono);
  font-size: 11px;
  line-height: 1;
  padding: 4px 8px;
  border-radius: 999px;
  color: var(--accent);
  border: 1px solid color-mix(in srgb, var(--accent) 40%, transparent);
  flex-shrink: 0;
  opacity: 0;
  transform: translateY(2px);
  transition: opacity .5s var(--ease-out), transform .5s var(--ease-out);
  transition-delay: calc(var(--i) * 120ms + 200ms);
}
[data-revealed] .badge { opacity: 1; transform: none; }
[data-revealed] .fill { transform: scaleX(1); }
[data-revealed] .pct { --num: var(--target); }

@media (max-width: 520px) {
  .meta { display: none; }
  .title { font-size: 14px; }
}
</style>
