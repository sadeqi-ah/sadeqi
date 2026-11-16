<template>
  <footer v-reveal class="footer no-print">
    <div class="top">
      <NuxtLink to="/" aria-label="Home">
        <SiteSignature size="footer" />
      </NuxtLink>
      <SocialLinks :order="['instagram', 'telegram', 'x', 'email', 'scholar', 'github']" />
    </div>
    <div class="meta">
      <p>© {{ new Date().getFullYear() }} AmirHossein Sadeghi</p>
      <span class="links">
        <VisitorCount v-if="visitors?.show && visitors.count != null" :count="visitors.count" :fresh="visitors.fresh" :hidden="visitors.hidden" />
        <a href="/rss.xml" class="rss">rss</a>
      </span>
    </div>
  </footer>
</template>

<script setup lang="ts">
const visitors = useVisitors()
</script>

<style scoped>
.footer {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding-top: 32px;
  border-top: 1px solid var(--border);
}
.top { display: flex; align-items: center; justify-content: space-between; }
.meta {
  display: flex;
  justify-content: space-between;
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--muted);
}
.links { display: flex; align-items: center; gap: 14px; }
.rss { transition: color 0.2s; }
.rss:hover { color: var(--text); }
</style>
