<script setup lang="ts">
/**
 * Home page teaser for the guestbook game. A button can only say "leave a
 * note"; this shows what's actually behind it: a real frame of the sea, one
 * line on what you do there, and how many bottles are waiting to be found.
 * The whole card is the link; on hover the picture drifts a little closer.
 */
const count = useBottleCount()
</script>

<template>
  <NuxtLink v-reveal to="/guestbook" class="teaser">
    <span class="shot">
      <img
        src="/guestbook-sea.webp"
        alt="A little boat sailing between low-poly islands, bottles glowing in the water"
        width="1040"
        height="520"
        loading="lazy"
        decoding="async"
      >
      <span class="badge">a tiny game</span>
    </span>
    <span class="body">
      <span class="title">Message in a bottle</span>
      <span class="desc">
        Sail a little sea, fish out notes other visitors left behind, and throw your own overboard.
      </span>
      <span class="foot">
        <span class="afloat">
          <span class="dot" aria-hidden="true" />
          <template v-if="count">{{ count }} bottles afloat</template>
          <template v-else>bottles afloat</template>
        </span>
        <span class="go">Set sail <span class="arrow" aria-hidden="true">→</span></span>
      </span>
    </span>
  </NuxtLink>
</template>

<style scoped>
.teaser {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border);
  border-radius: 12px;
  overflow: hidden;
  background: var(--bg);
  color: var(--text);
  transition:
    transform 0.35s var(--ease-spring),
    border-color 0.25s var(--ease-out),
    box-shadow 0.35s var(--ease-out);
}
.teaser:hover {
  transform: translateY(-2px);
  border-color: var(--border-strong);
  box-shadow: 0 14px 34px -18px var(--shadow);
}
.teaser:active { transform: translateY(0) scale(0.99); }
.teaser:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }

.shot {
  position: relative;
  display: block;
  aspect-ratio: 2 / 1;
  overflow: hidden;
  background: #7fd8e8;
}
.shot img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: scale(1.01);
  transition: transform 1.6s var(--ease-out), filter 0.6s var(--ease-out);
}
.teaser:hover .shot img { transform: scale(1.06) translate(-1%, 1%); filter: saturate(1.1) brightness(1.03); }
/* soft fade into the card at the bottom edge */
.shot::after {
  content: '';
  position: absolute;
  inset: auto 0 0;
  height: 30%;
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.08));
  pointer-events: none;
}
.badge {
  position: absolute;
  top: 10px;
  left: 10px;
  padding: 3px 8px;
  border-radius: 999px;
  font-family: var(--font-mono);
  font-size: 11px;
  color: #10324a;
  background: rgba(255, 255, 255, 0.78);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}

.body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 14px 16px 14px;
}
.title {
  font-family: var(--font-serif);
  font-style: italic;
  font-size: 22px;
  line-height: 1.2;
}
.desc { font-size: 14px; line-height: 1.55; color: var(--muted); }
.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 8px;
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--muted);
}
.afloat { display: inline-flex; align-items: center; gap: 8px; font-variant-numeric: tabular-nums; }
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
.go { color: var(--text); transition: color 0.2s; }
.arrow { display: inline-block; transition: transform 0.35s var(--ease-spring); }
.teaser:hover .arrow { transform: translateX(4px); }

@keyframes ping {
  0% { transform: scale(1); opacity: 0.6; }
  70%, 100% { transform: scale(3.2); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .dot::after { animation: none; }
  .teaser:hover .shot img { transform: scale(1.01); }
}
</style>
