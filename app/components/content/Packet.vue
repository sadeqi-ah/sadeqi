<script setup lang="ts">
/**
 * MDC inline component: mono text sitting on a wire, with a packet of light
 * crossing it every few seconds. Hovering sends them faster.
 *   :packet[network layer]
 */
</script>

<template>
  <span class="packet"><slot mdc-unwrap="p" /><i class="wire" aria-hidden="true"><i class="dot" /><i class="dot fast" /></i></span>
</template>

<style scoped>
.packet {
  position: relative;
  font-family: var(--font-mono);
  font-size: 0.95em;
  letter-spacing: -0.03em;
  color: var(--text);
  white-space: nowrap;
  cursor: default;
}
/* clips the dots, so they never widen the page */
.wire {
  position: absolute;
  left: 0;
  right: 0;
  bottom: -4px;
  height: 5px;
  overflow: hidden;
  pointer-events: none;
  background: linear-gradient(var(--border-strong), var(--border-strong)) 0 50% / 100% 1px no-repeat;
}
/* as wide as the wire with the light at its right end, so moving it by its own
   width is a plain transform and stays on the compositor */
.dot {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at calc(100% - 2.5px) 50%, var(--accent) 2.2px, transparent 2.6px),
    linear-gradient(90deg, transparent, var(--accent)) calc(100% - 3px) 50% / 22px 1px no-repeat;
  transform: translateX(calc(-100% - 3px));
  animation: cross 4.5s var(--ease-in-out) 2.6s infinite;
}
.fast { animation: cross-fast 0.9s linear infinite paused; opacity: 0; }
.packet:hover .fast { animation-play-state: running; opacity: 1; }
@keyframes cross {
  0% { transform: translateX(calc(-100% - 3px)); }
  28%, 100% { transform: translateX(24px); }
}
@keyframes cross-fast {
  from { transform: translateX(calc(-100% - 3px)); }
  to { transform: translateX(24px); }
}
@media (prefers-reduced-motion: reduce) { .dot { animation: none; } }
@media print { .wire { display: none; } }
</style>
