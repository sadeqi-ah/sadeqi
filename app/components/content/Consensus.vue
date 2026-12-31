<script setup lang="ts">
/**
 * MDC inline component: every letter starts slightly out of line, like nodes
 * that disagree, and hovering brings them into agreement one after another.
 * Without hover (touch) they settle once after load.
 *   :consensus{text="distributed consensus"}
 */
const props = defineProps<{ text: string }>()

// fixed offsets [y px, rotation deg], not random: server and client must match
const DRIFT = [[-1.5, -5], [1.5, 4], [-0.5, 6], [2, -4], [-2, 3], [1, -6], [-1, 5]] as const

const words = computed(() => {
  let n = 0
  return props.text.split(' ').map(word => [...word].map((char) => {
    const [y, r] = DRIFT[n % DRIFT.length]!
    return { char, style: { '--n': n++, '--y': `${y}px`, '--r': `${r}deg` } }
  }))
})
</script>

<template>
  <span class="consensus">
    <span class="sr-only">{{ text }}</span>
    <span aria-hidden="true"><template v-for="(word, w) in words" :key="w">{{ w ? ' ' : '' }}<span class="word"><span v-for="(l, i) in word" :key="i" class="letter" :style="l.style">{{ l.char }}</span></span></template></span>
  </span>
</template>

<style scoped>
.consensus { position: relative; font-weight: 500; color: var(--text); cursor: default; }
.word { white-space: nowrap; }
.letter {
  display: inline-block;
  transform: translateY(var(--y)) rotate(var(--r));
  transition: transform 0.45s var(--ease-spring);
  transition-delay: calc(var(--n) * 16ms);
}
.consensus:hover .letter { transform: none; }

@media (hover: none) {
  .letter { animation: agree 0.6s var(--ease-spring) calc(2s + var(--n) * 45ms) forwards; }
}
@keyframes agree { to { transform: none; } }
@media (prefers-reduced-motion: reduce) { .letter { transform: none; animation: none; } }
@media print { .letter { transform: none; } }
</style>
