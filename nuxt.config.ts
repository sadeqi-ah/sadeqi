import paperTheme, { paperDark } from './shiki-theme'

// Load gate. Runs in <head> before first paint: marks the page as JS-driven
// (so CSS can hold load animations and show the loader) and defines
//  - __appHydrated(): called by the ready.client plugin after hydration
//  - __appReady():    opens the gate (<html class="ready">); SiteLoader calls
//                     it once the signature has finished writing
// Fallback: if the app never hydrates, hide the loader and open the gate
// after 4s, so a failed bundle can't leave the page covered.
// Without JS there is no `js` class: no loader, CSS animates as usual.
const APP_READY = `(function(){var d=document.documentElement;d.classList.add('js');window.__appReady=function(){if(d.classList.contains('ready'))return;d.classList.add('ready');window.dispatchEvent(new Event('app:ready'))};window.__appHydrated=function(){window.__hydrated=true;window.dispatchEvent(new Event('app:hydrated'))};setTimeout(function(){if(window.__hydrated)return;var l=document.querySelector('.site-loader');if(l)l.style.display='none';var t=document.querySelector('[data-signature-target]');if(t)t.setAttribute('data-landed','');window.__appReady()},4000)})()`

// Theme, before first paint so there's no flash: the saved choice, else the
// OS preference. Keep in sync with app/composables/useTheme.ts.
const THEME = `(function(){try{var t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';var d=document.documentElement;d.classList.toggle('dark',t==='dark');var m=document.querySelector('meta[name=theme-color]');if(m)m.content=t==='dark'?'#0e0d0c':'#fafaf9'}catch(e){}})()`

// Watch [data-reveal] elements as soon as the HTML is parsed, without waiting
// for hydration, and reveal the ones in view the moment the page is ready.
// Options must match REVEAL_OPTIONS in app/plugins/reveal.ts.
const REVEAL_EARLY = `(function(){if(!('IntersectionObserver' in window))return;var d=document.documentElement;var q=[];function mark(el){el.setAttribute('data-revealed','')}window.addEventListener('app:ready',function(){q.forEach(mark);q=[]});var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;io.unobserve(e.target);if(d.classList.contains('ready'))mark(e.target);else q.push(e.target)})},{rootMargin:'0px 0px -8% 0px',threshold:0.08});document.querySelectorAll('[data-reveal]').forEach(function(el){io.observe(el)})})()`

// Cloudflare Pages sets CF_PAGES during its build; NITRO_PRESET covers local builds
const isCloudflare = !!process.env.CF_PAGES || /cloudflare/.test(process.env.NITRO_PRESET ?? '')

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-11-01',
  devtools: { enabled: true },

  modules: ['@nuxt/content', '@nuxt/fonts', '@vueuse/nuxt'],

  css: ['~/assets/css/main.css'],

  app: {
    pageTransition: { name: 'page', mode: 'out-in' },
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'AmirHossein Sadeghi',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'From pixels to packets — networking, research and the things I build.' },
        { name: 'theme-color', content: '#fafaf9' },
        { name: 'author', content: 'AmirHossein Sadeghi' },
        { name: 'robots', content: 'index, follow, max-image-preview:large' },
        { property: 'og:site_name', content: 'AmirHossein Sadeghi' },
        { property: 'og:locale', content: 'en_US' },
        { name: 'twitter:site', content: '@eysaaad' },
        { name: 'twitter:creator', content: '@eysaaad' },
      ],
      script: [
        { innerHTML: THEME, tagPosition: 'head' },
        { innerHTML: APP_READY, tagPosition: 'head' },
        { innerHTML: REVEAL_EARLY, tagPosition: 'bodyClose' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'alternate', type: 'application/rss+xml', title: 'Writing — AmirHossein Sadeghi', href: '/rss.xml' },
      ],
    },
  },

  runtimeConfig: {
    // optional: TMDB key for film/series posters (server/api/favourites); set NUXT_TMDB_KEY
    tmdbKey: '',
    // guestbook: hold new bottles until approved; set NUXT_BOTTLES_MODERATE=true
    bottlesModerate: false,
    // visitor counter (server/api/visits.post.ts), all set via env on Cloudflare:
    //  NUXT_VISITORS_MODE      hidden | auto | shown. auto stays hidden until REVEAL_AT, then switches itself on
    //  NUXT_VISITORS_REVEAL_AT threshold for auto
    //  NUXT_VISITORS_SALT      random string mixed into the daily visitor hash
    //  NUXT_VISITORS_OWNER_KEY secret: open /?me=<key> once to see the count while hidden and not be counted
    visitorsMode: 'auto',
    visitorsRevealAt: 1000,
    visitorsSalt: '',
    visitorsOwnerKey: '',
    public: {
      // absolute origin for canonical and Open Graph URLs; set NUXT_PUBLIC_SITE_URL to the real domain
      siteUrl: 'https://sadeqi.pages.dev',
    },
  },

  fonts: {
    families: [
      // Preload the latin faces the hero uses, so they're in before first paint
      // instead of swapping in (and visibly re-shaping the text) mid-animation.
      { name: 'Geist', provider: 'google', weights: [400, 500], preload: { subsets: ['latin'] } },
      { name: 'Geist Mono', provider: 'google', weights: [400], preload: { subsets: ['latin'] } },
      { name: 'Instrument Serif', provider: 'google', weights: [400], styles: ['normal', 'italic'], preload: { subsets: ['latin'], styles: ['italic'] } },
    ],
  },

  content: {
    experimental: { sqliteConnector: 'native' },
    build: {
      markdown: {
        highlight: {
          theme: { default: paperTheme, dark: paperDark },
          langs: ['yaml', 'bash', 'shell', 'python', 'ts', 'js', 'rust', 'json', 'toml', 'diff'],
        },
      },
    },
  },

  // music & films are hidden for now: send direct visits home
  routeRules: {
    '/music': { redirect: '/' },
    '/films': { redirect: '/' },
  },

  nitro: {
    // visitor counter store (server/utils/visitStore.ts): D1 binding STATS on
    // Cloudflare, a SQLite file for local dev and the Node server
    experimental: { database: true },
    database: {
      stats: isCloudflare
        ? { connector: 'cloudflare-d1', options: { bindingName: 'STATS' } }
        : { connector: 'node-sqlite', options: { path: './.data/stats.sqlite' } },
    },
    devDatabase: {
      stats: { connector: 'node-sqlite', options: { path: './.data/stats.sqlite' } },
    },
    // guestbook bottles (server/utils/bottleStore.ts). A folder on disk for
    // local dev and the Node server; a Cloudflare KV namespace (binding
    // BOTTLES, see wrangler.toml) when building for Cloudflare.
    storage: {
      bottles: isCloudflare
        ? { driver: 'cloudflare-kv-binding', binding: 'BOTTLES' }
        : { driver: 'fs', base: './.data/bottles' },
    },
    devStorage: {
      bottles: { driver: 'fs', base: './.data/bottles' },
    },
    prerender: {
      crawlLinks: true,
      routes: ['/', '/rss.xml'],
    },
  },
})
