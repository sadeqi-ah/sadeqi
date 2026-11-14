/**
 * Count this visitor, at most once a day per browser, and fetch the total.
 * Lives in a plugin rather than the footer: the footer hydrates only when
 * scrolled into view, and people who never scroll would go uncounted.
 * Waits for the app to be ready and the tab to be visible, so prerender
 * crawlers and background tabs don't count.
 *
 * /?me=<key> stores the owner key: you're never counted, and you see the
 * number even while the counter is hidden.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const visitors = useVisitors()

  const run = async () => {
    try {
      const url = new URL(location.href)
      const me = url.searchParams.get('me')
      if (me) {
        localStorage.setItem('visits:owner', me)
        url.searchParams.delete('me')
        history.replaceState(history.state, '', url)
      }
      const owner = localStorage.getItem('visits:owner') || undefined

      const today = new Date().toISOString().slice(0, 10)
      const counted = localStorage.getItem('visits:day') === today

      visitors.value = await $fetch('/api/visits', {
        method: 'POST',
        body: { count: !counted, owner },
      })
      if (!counted && !owner) localStorage.setItem('visits:day', today)
    }
    catch {
      // no counter is better than a broken page
    }
  }

  nuxtApp.hook('app:mounted', async () => {
    await whenAppReady()
    if (document.visibilityState === 'visible') return run()
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') run()
    }, { once: true })
  })
})
