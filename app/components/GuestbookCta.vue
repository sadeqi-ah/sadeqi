<script setup lang="ts">
/**
 * The home page's way into the guestbook. Same shape as a secondary UiButton,
 * so it sits with the rest of the hero; what makes it worth a click is a small
 * live signal: a pulsing dot and how many notes are already out at sea.
 * The count is fetched on the client and simply left out if it fails.
 */
import { HugeiconsIcon } from '@hugeicons/vue'
import { PencilEdit01Icon } from '@hugeicons/core-free-icons'

const { data } = useFetch('/api/bottles', { server: false, lazy: true, pick: ['total'] })
const count = computed(() => data.value?.total ?? 0)
</script>

<template>
  <NuxtLink to="/guestbook" class="cta">
    <span class="dot" aria-hidden="true" />
    <span class="label">Leave a note</span>
    <Transition name="count">
      <span v-if="count" class="count">{{ count }} afloat</span>
    </Transition>
    <HugeiconsIcon :icon="PencilEdit01Icon" :size="16" class="icon" aria-hidden="true" />
  </NuxtLink>
</template>

<style scoped>
.cta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px 8px 12px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--bg);
  color: var(--text);
  font-size: 13px;
  line-height: normal;
  white-space: nowrap;
  transition:
    transform 0.3s var(--ease-spring),
    border-color 0.2s var(--ease-out),
    box-shadow 0.25s var(--ease-out);
}
.cta:hover { transform: translateY(-1px); border-color: var(--border-strong); box-shadow: 0 2px 8px var(--shadow-soft); }
.cta:active { transform: translateY(0) scale(0.97); }

/* a live dot with a slow ring, like a status light */
.dot {
  position: relative;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--success);
}
.dot::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: var(--success);
  animation: ping 2.4s var(--ease-out) infinite;
}

.label { font-weight: 500; }
.count {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--muted);
  padding-left: 8px;
  border-left: 1px solid var(--border);
}
.icon { color: var(--muted); transition: transform 0.35s var(--ease-spring), color 0.2s; }
/* hover: the pen scribbles */
.cta:hover .icon { color: var(--text); animation: scribble 0.6s var(--ease-in-out); }

.count-enter-active { transition: opacity 0.4s var(--ease-out), transform 0.4s var(--ease-out); }
.count-enter-from { opacity: 0; transform: translateX(-4px); }

@keyframes ping {
  0% { transform: scale(1); opacity: 0.6; }
  70%, 100% { transform: scale(3.2); opacity: 0; }
}
@keyframes scribble {
  0%, 100% { transform: none; }
  25% { transform: translate(-1px, 1px) rotate(-10deg); }
  50% { transform: translate(1px, -1px) rotate(6deg); }
  75% { transform: translate(-1px, 0) rotate(-4deg); }
}

@media (prefers-reduced-motion: reduce) {
  .dot::after, .cta:hover .icon { animation: none; }
}
</style>
