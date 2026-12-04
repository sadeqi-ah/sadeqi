<script setup lang="ts">
/**
 * ASCII wave hanging from the top of the page, behind the nav.
 *
 * A grid of monospace cells. Each column has a height (a few slow sines plus
 * a fixed jag per column, so it drips like stalactites); cells above that
 * line are drawn, densest glyphs at the top edge thinning to dots at the tip.
 * The cursor tugs nearby columns toward it on springs (they wobble back and
 * the tug spreads to neighbours), and a click
 * sends a ripple sideways along the wave. Grows in once the load gate opens,
 * pauses off-screen and in background tabs, and is a single still frame
 * under prefers-reduced-motion.
 */
const props = withDefaults(defineProps<{ height?: number, delay?: number, active?: boolean }>(), {
  height: 150,
  active: true,
  delay: 600,
})

const canvas = ref<HTMLCanvasElement>()

// dense → sparse
const RAMP = '@%#*+=-:·.'
const CELL_W = 8
const CELL_H = 12
const FPS = 30
const GROW_MS = 1600
// how far the wave reaches from centre before fading out sideways (px)
const SPREAD = 520

let ctx: CanvasRenderingContext2D | null = null
let cols = 0
let rows = 0
let width = 0
let jag: number[] = []
// Olive gradient by height on screen, matching the jacket in the toon
// portrait: deep olive at the top, lightening to a soft lime at the tips.
// Dark theme is pushed brighter than the jacket itself because glyphs draw
// at ~0.6 alpha on near-black, which mutes everything. Light theme is
// deeper and much more saturated: a true olive at 0.6 alpha over the cream
// page blends to khaki and reads as grey.
const STOPS = {
  dark: ['#7d9a1e', '#8fae26', '#a0bf33', '#b2cd4a', '#c4da66', '#d6e68a'],
  light: ['#3f7000', '#4a8000', '#558f00', '#609c00', '#6ba806', '#76b310'],
}
const BANDS = 16
// quantised so each frame sets fillStyle once per band, not once per glyph
let palette: string[] = []
// thin glyphs on a pale page wash out to grey at the dark-theme alpha
let alphaBoost = 1
// glyphs to draw this frame, grouped by band: [x, y, alpha, glyph index]
let batches: number[][] = []
let font = '11px monospace'
let raf = 0
let last = 0
let startedAt = 0
let running = false
let visible = true
let reduced = false
let started = false
let pointerX = -1e4
let pointerY = -1e4
let lastPointerX = -1e4
let energy = 0 // pointer speed, eased: fast swipes pull harder
// per-column spring: the cursor tugs columns down, they wobble back
let swell: number[] = []
let vel: number[] = []
// click ripples travelling sideways along the wave
let ripples: { x: number, born: number }[] = []
// rects (canvas px) the wave dims behind so nav text stays readable
let holes: DOMRect[] = []
// The nav slides down 8px (nav-in) at a moment that depends on the loader,
// fonts and idle time, so any one-off measurement can catch it mid-slide and
// leave the dimmed zone sitting above the pills. Re-measure from the draw
// loop instead: two getBoundingClientRect calls every 250ms, and any shift
// (animation, font swap, layout change) corrects itself.
const HOLES_EVERY_MS = 250
let holesAt = -Infinity

const cleanups: (() => void)[] = []

// cheap deterministic hash → [0, 1)
function hash(a: number, b: number) {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return s - Math.floor(s)
}

function hexToRgb(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const
}

function buildPalette(stops: string[]) {
  const rgb = stops.map(hexToRgb)
  return Array.from({ length: BANDS }, (_, i) => {
    const p = (i / (BANDS - 1)) * (rgb.length - 1)
    const k = Math.min(Math.floor(p), rgb.length - 2)
    const f = p - k
    const [a, b] = [rgb[k]!, rgb[k + 1]!]
    const mix = (j: number) => Math.round(a[j]! + (b[j]! - a[j]!) * f)
    return `rgb(${mix(0)} ${mix(1)} ${mix(2)})`
  })
}

function readTheme() {
  const css = getComputedStyle(document.documentElement)
  const dark = document.documentElement.classList.contains('dark')
  palette = buildPalette(STOPS[dark ? 'dark' : 'light'])
  alphaBoost = dark ? 1 : 1.5
  font = `11px ${css.getPropertyValue('--font-mono').trim() || 'monospace'}`
}

function measureHoles() {
  const el = canvas.value
  if (!el) return
  const box = el.getBoundingClientRect()
  // the visible pills themselves (each link, ⌘K, theme), no padding: the
  // .nav wrapper has 4px padding and .tools has none, so measuring the
  // groups made the left band taller than the right
  holes = [...document.querySelectorAll('.nav .link, .nav-wrap .tools > *')].map((n) => {
    const r = n.getBoundingClientRect()
    return new DOMRect(r.left - box.left, r.top - box.top, r.width, r.height)
  })
}

function resize() {
  const el = canvas.value
  if (!el || !ctx) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  width = el.clientWidth
  el.width = Math.round(width * dpr)
  el.height = Math.round(props.height * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  cols = Math.ceil(width / CELL_W)
  rows = Math.ceil(props.height / CELL_H)
  jag = Array.from({ length: cols }, (_, i) => hash(i, 7))
  swell = Array.from({ length: cols }, (_, i) => swell[i] ?? 0)
  vel = Array.from({ length: cols }, (_, i) => vel[i] ?? 0)
  measureHoles()
}

// How much of a glyph's cell (0..1) the nav pills cover. Dimming by coverage
// rather than "is the cell centre inside" keeps the band from snapping to the
// 12px row grid: half-covered rows get half the dim, so the edge hugs the
// pills, and the 2px gaps between links stay covered.
function holeCover(x: number, y: number) {
  let cover = 0
  for (const h of holes) {
    const w = Math.min(x + CELL_W, h.right) - Math.max(x, h.left)
    if (w <= 0) continue
    const v = Math.min(y + CELL_H, h.bottom) - Math.max(y, h.top)
    if (v <= 0) continue
    cover += (w * v) / (CELL_W * CELL_H)
  }
  return Math.min(cover, 1)
}

function draw(now: number) {
  if (!ctx) return
  if (now - holesAt > HOLES_EVERY_MS) {
    measureHoles()
    holesAt = now
  }
  const t = now / 1000
  const grow = reduced ? 1 : easeOut(Math.min((now - startedAt) / GROW_MS, 1))
  const maxRows = rows
  const mid = width / 2

  ctx.clearRect(0, 0, width, props.height)
  if (batches.length !== BANDS) batches = Array.from({ length: BANDS }, () => [])
  ctx.font = font
  ctx.textBaseline = 'top'

  // ── physics (skipped under reduced motion) ──
  const inReach = pointerY > -40 && pointerY < props.height + 120
  if (!reduced) {
    energy = energy * 0.85 + Math.min(Math.abs(pointerX - lastPointerX) / 25, 1) * 0.15
    lastPointerX = pointerX
    // how far down the cursor drags the tips: toward its own row
    const pull = Math.min(Math.max(pointerY / props.height, 0.35), 1.1)
    for (let c = 0; c < cols; c++) {
      const cx = c * CELL_W + CELL_W / 2
      const near = inReach ? Math.exp(-((cx - pointerX) ** 2) / (2 * 70 ** 2)) : 0
      const target = near * pull * (0.55 + 0.45 * energy)
      // neighbours drag each other, so a tug spreads like jelly
      const spread = ((swell[c - 1] ?? swell[c]!) + (swell[c + 1] ?? swell[c]!)) / 2 - swell[c]!
      vel[c] = (vel[c]! + (target - swell[c]!) * 0.16 + spread * 0.25) * 0.8
      swell[c] = swell[c]! + vel[c]!
    }
    ripples = ripples.filter(r => now - r.born < 2600)
  }

  for (let c = 0; c < cols; c++) {
    const x = c * CELL_W
    const cx = x + CELL_W / 2

    // sideways fade: full in the middle, gone by SPREAD from centre
    const side = 1 - smooth(Math.abs(cx - mid) / SPREAD)
    if (side <= 0) continue

    // a click sends a bump outward both ways, fading as it goes
    let ripple = 0
    for (const r of ripples) {
      const age = (now - r.born) / 1000
      const front = age * 380
      ripple += Math.exp(-((Math.abs(cx - r.x) - front) ** 2) / (2 * 48 ** 2)) * Math.exp(-age * 1.0)
    }

    const wave = 0.5
      + 0.13 * Math.sin(c * 0.07 + t * 0.55)
      + 0.08 * Math.sin(c * 0.19 - t * 0.9)
      + 0.04 * Math.sin(c * 0.53 + t * 1.6)
      + 0.32 * jag[c]! ** 4
      + 0.6 * swell[c]!
      + 0.7 * ripple
    const h = Math.min(Math.max(0, wave), 1.15) * maxRows * grow * (0.3 + 0.7 * side)

    for (let r = 0; r < maxRows && r < h; r++) {
      const y = r * CELL_H
      const depth = r / h // 0 at the top edge, → 1 at the tip
      // flicker: nudge the glyph a step up/down a few times a second
      const jitter = hash(c * 13 + r, Math.floor(t * 6 + jag[c]! * 10)) - 0.5
      // dense body, thinning only toward the tip
      const level = Math.min(RAMP.length - 1, Math.max(0, Math.floor(depth ** 1.8 * RAMP.length + jitter * 1.6)))
      const isTip = depth > 0.78

      let alpha = Math.min(1, (isTip ? 0.95 : 0.6) * alphaBoost) * side * (1 - depth * 0.2)
      alpha *= 1 - 0.72 * holeCover(x, y)

      // colour by where the glyph sits on screen, not along its own column:
      // short columns stay blue, only the long drips reach orange
      const band = Math.min(BANDS - 1, Math.floor((y / props.height) * 1.15 * BANDS))
      batches[band]!.push(x, y, alpha, level)
    }
  }

  for (let b = 0; b < BANDS; b++) {
    const list = batches[b]!
    if (!list.length) continue
    ctx.fillStyle = palette[b]!
    for (let i = 0; i < list.length; i += 4) {
      ctx.globalAlpha = list[i + 2]!
      ctx.fillText(RAMP[list[i + 3]!]!, list[i]!, list[i + 1]!)
    }
    list.length = 0
  }
  ctx.globalAlpha = 1
}

function frame(now: number) {
  raf = 0
  if (!running) return
  if (now - last >= 1000 / FPS) {
    last = now
    draw(now)
  }
  raf = requestAnimationFrame(frame)
}

function updateRunning() {
  const should = started && props.active && !reduced && visible && !document.hidden
  if (should === running) return
  running = should
  if (running && !raf) raf = requestAnimationFrame(frame)
}

function start() {
  started = true
  startedAt = performance.now()
  measureHoles()
  if (reduced) draw(startedAt)
  updateRunning()
}

function easeOut(p: number) { return 1 - (1 - p) ** 3 }
function smooth(p: number) {
  const q = Math.min(Math.max(p, 0), 1)
  return q * q * (3 - 2 * q)
}

onMounted(async () => {
  const el = canvas.value
  if (!el) return
  ctx = el.getContext('2d')
  if (!ctx) return

  const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced = mq.matches
  const onMotion = () => {
    reduced = mq.matches
    if (reduced && started) draw(performance.now())
    updateRunning()
  }
  mq.addEventListener('change', onMotion)
  cleanups.push(() => mq.removeEventListener('change', onMotion))

  readTheme()
  // re-read colours when the theme toggles (class on <html>)
  const mo = new MutationObserver(() => {
    readTheme()
    if (!running && started) draw(performance.now())
  })
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  cleanups.push(() => mo.disconnect())

  resize()
  const ro = new ResizeObserver(() => {
    resize()
    if (!running && started) draw(performance.now())
  })
  ro.observe(el)
  cleanups.push(() => ro.disconnect())

  const io = new IntersectionObserver(([e]) => {
    visible = !!e?.isIntersecting
    updateRunning()
  })
  io.observe(el)
  cleanups.push(() => io.disconnect())

  const onVis = () => updateRunning()
  document.addEventListener('visibilitychange', onVis)
  cleanups.push(() => document.removeEventListener('visibilitychange', onVis))

  const onPointer = (e: PointerEvent) => {
    const box = el.getBoundingClientRect()
    pointerX = e.clientX - box.left
    pointerY = e.clientY - box.top
  }
  const onLeave = () => { pointerX = pointerY = -1e4 }
  // click anywhere near the wave (nav included) drops a ripple
  const onDown = (e: PointerEvent) => {
    onPointer(e)
    if (!started || reduced || pointerY > props.height + 60) return
    ripples.push({ x: pointerX, born: performance.now() })
    if (ripples.length > 6) ripples.shift()
  }
  window.addEventListener('pointermove', onPointer, { passive: true })
  window.addEventListener('pointerdown', onDown, { passive: true })
  document.addEventListener('pointerleave', onLeave)
  cleanups.push(() => {
    window.removeEventListener('pointermove', onPointer)
    window.removeEventListener('pointerdown', onDown)
    document.removeEventListener('pointerleave', onLeave)
  })

  // fonts swap in after mount
  await document.fonts?.ready
  readTheme()

  cleanups.push(useSettledStart(start, props.delay))
})

// leaving home: fade out (CSS), then stop drawing; coming back: run again
watch(() => props.active, (on) => {
  if (on) updateRunning()
  else setTimeout(updateRunning, 450)
})

onBeforeUnmount(() => {
  running = false
  cancelAnimationFrame(raf)
  cleanups.forEach(fn => fn())
})
</script>

<template>
  <canvas ref="canvas" class="hero-wave no-print" :class="{ off: !active }" :style="{ height: `${height}px` }" aria-hidden="true" />
</template>

<style scoped>
.hero-wave {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  /* under everything in the flow; the page background is painted on the root */
  z-index: -1;
  pointer-events: none;
  transition: opacity 0.4s var(--ease-out);
}
.hero-wave.off { opacity: 0; }
</style>
