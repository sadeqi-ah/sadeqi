/**
 * GitHub contribution calendar for the account in content/site.yml.
 *
 * No token needed: github.com serves the profile's calendar as an HTML
 * fragment (the same one the profile page loads). Each day is a <td> with
 * data-date and data-level (0–4); the exact count lives in a matching
 * <tool-tip for="…">. Cached for a few hours.
 */
export interface ContributionDay {
  date: string
  count: number
  level: 0 | 1 | 2 | 3 | 4
}

export interface Contributions {
  user: string
  total: number
  /** columns of 7 days, Sunday first; the first week may start mid-week */
  weeks: (ContributionDay | null)[][]
}

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36'

export default defineCachedEventHandler(async (event): Promise<Contributions | null> => {
  const site = await queryCollection(event, 'site').first().catch(() => null) as { socials?: { github?: string } } | null
  const user = site?.socials?.github?.match(/github\.com\/([^/?#]+)/)?.[1] ?? 'sadeqi-ah'

  const html = await $fetch<string>(`https://github.com/users/${user}/contributions`, {
    headers: { 'user-agent': UA },
    responseType: 'text',
  })

  // tooltip text by cell id: "3 contributions on May 2nd." / "No contributions on …"
  const counts = new Map<string, number>()
  for (const m of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]*)</g)) {
    const n = m[2]!.trim().match(/^(\d+)/)
    counts.set(m[1]!, n ? Number(n[1]) : 0)
  }

  const days: ContributionDay[] = []
  for (const m of html.matchAll(/<td\b[^>]*ContributionCalendar-day[^>]*>/g)) {
    const tag = m[0]
    const date = tag.match(/data-date="([^"]+)"/)?.[1]
    const id = tag.match(/\bid="([^"]+)"/)?.[1]
    const level = Number(tag.match(/data-level="(\d)"/)?.[1] ?? 0) as ContributionDay['level']
    if (date) days.push({ date, level, count: (id && counts.get(id)) || 0 })
  }
  if (!days.length) throw createError({ statusCode: 502, statusMessage: 'GitHub calendar changed shape' })

  // The HTML table is row-major (one row per weekday); rebuild it as weeks.
  days.sort((a, b) => a.date.localeCompare(b.date))
  const weeks: (ContributionDay | null)[][] = []
  let week: (ContributionDay | null)[] = Array(new Date(`${days[0]!.date}T00:00:00Z`).getUTCDay()).fill(null)
  for (const day of days) {
    week.push(day)
    if (week.length === 7) { weeks.push(week); week = [] }
  }
  if (week.length) weeks.push(week)

  const total = Number(html.match(/([\d,]+)\s+contributions?\s+in the last year/)?.[1]?.replace(/,/g, ''))
    || days.reduce((s, d) => s + d.count, 0)

  return { user, total, weeks }
}, { name: 'contributions', maxAge: 60 * 60 * 6, swr: true })
