<template>
  <span ref="root" class="visitors" :aria-label="`${label} visitors`">
    <span class="dot" aria-hidden="true" />
    <span class="num" aria-hidden="true">
      <template v-for="(c, i) in chars" :key="i">
        <span v-if="c.comma" class="comma">,</span>
        <span v-else class="digit">
          <span
            class="col"
            :style="{ transform: `translateY(${-current[c.i]}em)`, transitionDelay: `${(digits.length - 1 - c.i) * 60}ms` }"
          >
            <span v-for="n in 10" :key="n">{{ n - 1 }}</span>
          </span>
        </span>
      </template>
    </span>
    <span aria-hidden="true">visitors</span>
    <span v-if="hidden" class="tag" aria-hidden="true">(hidden)</span>
  </span>
</template>

<script setup lang="ts">
const props = defineProps<{ count: number, fresh?: boolean, hidden?: boolean }>()

const label = computed(() => props.count.toLocaleString('en-US'))
const digits = computed(() => String(props.count).split('').map(Number))

// digits and thousands separators in display order
const chars = computed(() => {
  const len = digits.value.length
  const out: { comma?: true, i: number }[] = []
  digits.value.forEach((_, i) => {
    if (i > 0 && (len - i) % 3 === 0) out.push({ comma: true, i })
    out.push({ i })
  })
  return out
})

// 0: all zeros, 1: before this visit was counted, 2: the real number
const stage = ref(0)
const current = computed(() => {
  if (stage.value === 0) return digits.value.map(() => 0)
  if (stage.value === 1) return String(props.count - 1).padStart(digits.value.length, '0').split('').map(Number)
  return digits.value
})

const root = ref<HTMLElement>()
const reduced = import.meta.client && matchMedia('(prefers-reduced-motion: reduce)').matches

onMounted(() => {
  // spin up when it scrolls into view; a fresh visit rolls the last digit one step after
  const { stop } = useIntersectionObserver(root, ([e]) => {
    if (!e?.isIntersecting) return
    stop()
    const fresh = props.fresh && props.count > 0
    stage.value = fresh ? 1 : 2
    if (fresh) setTimeout(() => (stage.value = 2), reduced ? 0 : 1300)
  }, { threshold: 0.6 })
})
</script>

<style scoped>
.visitors {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-variant-numeric: tabular-nums;
}
.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--success);
  animation: pulse 2.4s ease-in-out infinite;
}
.num {
  display: inline-flex;
  color: var(--text);
  font-weight: 500;
}
.digit {
  display: inline-block;
  height: 1em;
  line-height: 1;
  overflow: hidden;
}
.col {
  display: flex;
  flex-direction: column;
  transition: transform 900ms var(--ease-out, cubic-bezier(0.16, 1, 0.3, 1));
}
.col > span { display: block; height: 1em; line-height: 1; }
.comma { line-height: 1; margin-right: 0.5px; }
.tag { opacity: 0.7; }
@keyframes pulse { 0%, 100% { opacity: 1 } 50% { opacity: 0.4 } }
@media (prefers-reduced-motion: reduce) {
  .col { transition: none; }
  .dot { animation: none; }
}
</style>
