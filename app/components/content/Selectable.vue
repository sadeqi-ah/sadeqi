<script setup lang="ts">
/**
 * MDC inline component: a word treated as a layer on a design canvas. Serif
 * italic like "pixels" in the hero; hovering selects it with a frame and four
 * corner handles. It selects itself once after load so the effect is findable.
 *   :selectable[interface]
 */
</script>

<template>
  <span class="sel"><slot mdc-unwrap="p" /><i class="frame" aria-hidden="true" /></span>
</template>

<style scoped>
.sel {
  position: relative;
  font-family: var(--font-serif);
  font-style: italic;
  font-size: 1.24em;
  line-height: 1;
  color: var(--text);
  white-space: nowrap;
  cursor: default;
}
.frame {
  --h: 5px;
  --dot: linear-gradient(var(--accent), var(--accent));
  position: absolute;
  inset: 0 -3px -2px;
  pointer-events: none;
  /* the outline sits in the middle of the handles */
  background:
    var(--dot) 0 0 / var(--h) var(--h),
    var(--dot) 100% 0 / var(--h) var(--h),
    var(--dot) 0 100% / var(--h) var(--h),
    var(--dot) 100% 100% / var(--h) var(--h);
  background-repeat: no-repeat;
  opacity: 0;
  transform: scale(1.12, 1.3);
  transition: opacity 0.18s var(--ease-out), transform 0.35s var(--ease-spring);
  animation: select-once 2.2s var(--ease-out) 1.6s;
}
.frame::before {
  content: '';
  position: absolute;
  inset: 2px;
  border: 1px solid var(--accent);
}
.sel:hover .frame { opacity: 1; transform: none; }
@keyframes select-once {
  0% { opacity: 0; transform: scale(1.12, 1.3); }
  14%, 80% { opacity: 1; transform: none; }
  100% { opacity: 0; transform: none; }
}
@media (prefers-reduced-motion: reduce) { .frame { animation: none; } }
@media print { .frame { display: none; } }
</style>
