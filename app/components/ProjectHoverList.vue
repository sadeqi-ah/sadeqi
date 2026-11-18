<script setup lang="ts">
/**
 * Project rows with a floating preview: hovering a row shows a banner of that
 * project that trails the cursor. All banners sit stacked in one clipped
 * frame, so moving between rows slides the stack to the next one instead of
 * swapping images. The frame tilts a little with horizontal speed.
 *
 * Banner: the project's `banner`, else its `thumbnail`, else GitHub's social
 * card for its repo (a live request that GitHub may rate-limit).
 * Pointer-only; touch devices just get the plain rows.
 */
interface Project {
  title: string
  short: string
  year: string
  logo?: string
  thumbnail?: string
  banner?: string
  links?: { label: string, href?: string }[]
}

const props = defineProps<{ projects: Project[], to?: string }>()

const banner = (p: Project) => {
  if (p.banner) return p.banner
  if (p.thumbnail) return p.thumbnail
  const repo = p.links?.map(l => l.href?.match(/github\.com\/([^/]+\/[^/?#]+)/)?.[1]).find(Boolean)
  return repo ? `https://opengraph.githubassets.com/1/${repo}` : undefined
}
const items = computed(() => props.projects.map(p => ({ ...p, banner: banner(p) })))

// a banner that fails to load (e.g. GitHub rate-limits its cards) just isn't shown
const failed = ref(new Set<number>())
const active = ref(-1)
const visible = ref(false)
const frame = ref<HTMLElement>()

// cursor target → eased position, read every frame while the preview is up
const target = { x: 0, y: 0 }
const pos = { x: 0, y: 0, tilt: 0 }
let raf = 0
let primed = false

function tick() {
  const dx = target.x - pos.x
  pos.x += dx * 0.16
  pos.y += (target.y - pos.y) * 0.16
  pos.tilt += (Math.max(-8, Math.min(8, dx * 0.12)) - pos.tilt) * 0.12
  frame.value?.style.setProperty('transform', `translate3d(${pos.x}px, ${pos.y}px, 0) rotate(${pos.tilt}deg)`)
  const settled = !visible.value && Math.abs(dx) < 0.3 && Math.abs(pos.tilt) < 0.05
  raf = settled ? 0 : requestAnimationFrame(tick)
}

function onMove(e: PointerEvent) {
  if (e.pointerType !== 'mouse') return
  target.x = e.clientX
  target.y = e.clientY
  if (!primed) { pos.x = target.x; pos.y = target.y; primed = true }
  if (!raf) raf = requestAnimationFrame(tick)
}

function enter(i: number, e: PointerEvent) {
  if (e.pointerType !== 'mouse') return
  if (!items.value[i]?.banner || failed.value.has(i)) { visible.value = false; return }
  if (!visible.value) { pos.x = e.clientX; pos.y = e.clientY; primed = true }
  active.value = i
  visible.value = true
  onMove(e)
}
function leave() {
  visible.value = false
  primed = false
}

onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>

<template>
  <div v-reveal class="list" @pointermove="onMove" @pointerleave="leave">
    <div
      v-for="(p, i) in items"
      :key="p.title"
      class="item"
      @pointerenter="enter(i, $event)"
    >
      <ListRow
        :icon="p.logo ?? true"
        :title="p.title"
        :description="p.short"
        :meta="p.year"
        :to="to"
      />
    </div>

    <ClientOnly>
      <Teleport to="body">
        <div ref="frame" class="preview" aria-hidden="true">
          <div class="card" :class="{ on: visible }">
            <div class="stack" :style="{ transform: `translateY(${-100 * Math.max(active, 0)}%)` }">
              <div v-for="(p, i) in items" :key="p.title" class="slide">
                <img v-if="p.banner" :src="p.banner" alt="" decoding="async" @error="failed.add(i)">
              </div>
            </div>
          </div>
        </div>
      </Teleport>
    </ClientOnly>
  </div>
</template>

<style scoped>
.list { display: flex; flex-direction: column; }

.preview {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 50;
  pointer-events: none;
  will-change: transform;
}
/* centred on the cursor, lifted a little so the row under it stays readable */
.card {
  position: absolute;
  left: 0;
  top: 0;
  width: 260px;
  aspect-ratio: 2 / 1;
  translate: -50% calc(-100% - 22px);
  border-radius: 10px;
  overflow: hidden;
  background: var(--surface);
  box-shadow:
    0 0 0 1px var(--hairline),
    0 18px 40px -12px var(--shadow);
  scale: 0;
  opacity: 0;
  transition:
    scale 0.35s var(--ease-out),
    opacity 0.25s var(--ease-out);
}
.card.on { scale: 1; opacity: 1; transition: scale 0.45s var(--ease-spring), opacity 0.2s var(--ease-out); }
.stack {
  height: 100%;
  transition: transform 0.5s var(--ease-out);
}
.slide { height: 100%; }
.slide img { width: 100%; height: 100%; object-fit: cover; display: block; }

@media (hover: none), (prefers-reduced-motion: reduce) {
  .preview { display: none; }
}
</style>
