<script setup lang="ts">
/**
 * A small burst of sparks wherever you click: short strokes fly out from the
 * pointer and shrink away. One fixed canvas over the page that ignores the
 * pointer; it only draws while a burst is alive, then the loop stops.
 * Off on the guestbook (the game owns its clicks) and for reduced motion.
 */
const COUNT = 8 // strokes per burst
const RADIUS = 18 // how far they travel, px
const LENGTH = 9 // stroke length at the start, px
const DURATION = 420 // ms

interface Burst { x: number, y: number, t0: number, color: string }

const canvas = ref<HTMLCanvasElement>()
const route = useRoute()
const bursts: Burst[] = []
let raf = 0

const easeOut = (t: number) => 1 - (1 - t) ** 3

function draw(now: number) {
  const c = canvas.value
  const ctx = c?.getContext('2d')
  if (!c || !ctx) return
  const dpr = window.devicePixelRatio || 1
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, c.width, c.height)
  ctx.lineCap = 'round'
  ctx.lineWidth = 1.6

  for (let i = bursts.length - 1; i >= 0; i--) {
    const b = bursts[i]!
    const t = (now - b.t0) / DURATION
    if (t >= 1) { bursts.splice(i, 1); continue }
    const e = easeOut(t)
    const dist = e * RADIUS
    const len = LENGTH * (1 - e)
    ctx.strokeStyle = b.color
    ctx.globalAlpha = 1 - t * 0.6
    for (let k = 0; k < COUNT; k++) {
      const a = (Math.PI * 2 * k) / COUNT
      const cos = Math.cos(a)
      const sin = Math.sin(a)
      ctx.beginPath()
      ctx.moveTo(b.x + cos * dist, b.y + sin * dist)
      ctx.lineTo(b.x + cos * (dist + len), b.y + sin * (dist + len))
      ctx.stroke()
    }
  }
  ctx.globalAlpha = 1
  raf = bursts.length ? requestAnimationFrame(draw) : 0
}

function resize() {
  const c = canvas.value
  if (!c) return
  const dpr = window.devicePixelRatio || 1
  c.width = Math.round(window.innerWidth * dpr)
  c.height = Math.round(window.innerHeight * dpr)
}

let reduced: MediaQueryList | undefined

function onClick(e: PointerEvent) {
  if (route.path.startsWith('/guestbook') || reduced?.matches) return
  if (e.button !== 0) return
  const color = getComputedStyle(document.documentElement).getPropertyValue('--text').trim() || '#111'
  bursts.push({ x: e.clientX, y: e.clientY, t0: performance.now(), color })
  if (!raf) raf = requestAnimationFrame(draw)
}

onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  resize()
  window.addEventListener('resize', resize, { passive: true })
  window.addEventListener('pointerdown', onClick, { passive: true })
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', resize)
  window.removeEventListener('pointerdown', onClick)
  cancelAnimationFrame(raf)
})
</script>

<template>
  <canvas ref="canvas" class="click-spark" aria-hidden="true" />
</template>

<style scoped>
.click-spark {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  pointer-events: none;
  z-index: 9999;
}
</style>
