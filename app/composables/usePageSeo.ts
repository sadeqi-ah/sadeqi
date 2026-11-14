export interface PageSeo {
  title: string
  description: string
  /** path on this site, e.g. '/guestbook' */
  path: string
  /** absolute-ish: path under /public, e.g. '/og-home.jpg' */
  image: string
  imageAlt: string
  /** shorter title for link previews (defaults to title) */
  ogTitle?: string
  type?: 'website' | 'article' | 'profile'
}

/**
 * Title, description, canonical, Open Graph and Twitter card for a page.
 * Image and canonical URLs must be absolute for link previews, so they're
 * built from the public siteUrl (NUXT_PUBLIC_SITE_URL). The home page is
 * prerendered, so the request origin isn't known at build time.
 */
export function usePageSeo(seo: PageSeo) {
  const base = String(useRuntimeConfig().public.siteUrl).replace(/\/$/, '')
  const url = base + seo.path
  const image = base + seo.image
  useSeoMeta({
    title: seo.title,
    description: seo.description,
    ogType: seo.type ?? 'website',
    ogUrl: url,
    ogTitle: seo.ogTitle ?? seo.title,
    ogDescription: seo.description,
    ogImage: image,
    ogImageWidth: 1200,
    ogImageHeight: 630,
    ogImageType: 'image/jpeg',
    ogImageAlt: seo.imageAlt,
    twitterCard: 'summary_large_image',
    twitterTitle: seo.ogTitle ?? seo.title,
    twitterDescription: seo.description,
    twitterImage: image,
    twitterImageAlt: seo.imageAlt,
  })
  useHead({ link: [{ rel: 'canonical', href: url }] })
}
