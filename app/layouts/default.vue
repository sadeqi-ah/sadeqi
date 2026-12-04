<script setup lang="ts">
const route = useRoute()
</script>

<template>
  <div class="shell">
    <!-- home only. Stays mounted and fades out elsewhere (a <Transition>
         inside <ClientOnly> threw on hydration); it pauses itself while hidden -->
    <ClientOnly>
      <HeroWave :active="route.path === '/'" />
    </ClientOnly>
    <SiteNav />
    <slot />
    <!-- not needed for first paint: hydrate once the browser is idle -->
    <LazyCommandPalette hydrate-on-idle />
  </div>
</template>

<style scoped>
.shell {
  width: min(var(--container), 100% - var(--gutter) * 2);
  margin-inline: auto;
  padding: 40px 0 64px;
}
</style>
