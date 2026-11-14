/**
 * Visitor counter. One unique visitor per day: the hash is
 * SHA-256(salt + day + ip + user agent), so the IP is never stored and
 * visits on different days can't be linked. The display mode is decided here,
 * at request time, so changing it needs no redeploy (the home page is
 * prerendered; nothing about the counter is baked into its HTML).
 */
import type { VisitsResponse } from '#shared/utils/visits'

const BOT = /bot|crawl|spider|preview|headless|lighthouse|slurp|facebookexternalhit|python-requests|curl|wget/i

async function sha256(s: string) {
  const buf = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('')
}

/** constant-ish time compare */
function same(a: string, b: string) {
  if (a.length !== b.length) return false
  let r = 0
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return r === 0
}

export default defineEventHandler(async (event): Promise<VisitsResponse> => {
  setResponseHeader(event, 'cache-control', 'no-store')
  const cfg = useRuntimeConfig(event)
  const body = await readBody<{ count?: boolean, owner?: string }>(event).catch(() => null)

  const mode = String(cfg.visitorsMode)
  const revealAt = Number(cfg.visitorsRevealAt) || 0
  const ownerKey = String(cfg.visitorsOwnerKey || '')
  const isOwner = !!ownerKey && typeof body?.owner === 'string' && same(body.owner, ownerKey)

  const ua = getRequestHeader(event, 'user-agent') ?? ''
  const wantsCount = body?.count !== false && !isOwner && !!ua && !BOT.test(ua)

  let count: number
  let fresh = false
  if (wantsCount) {
    const day = new Date().toISOString().slice(0, 10)
    const ip = getRequestIP(event, { xForwardedFor: true }) ?? ''
    const hash = (await sha256(`${cfg.visitorsSalt}|${day}|${ip}|${ua}`)).slice(0, 16)
    ;({ count, fresh } = await hitVisit(hash, day))
  }
  else {
    count = await readVisits()
  }

  const open = mode === 'shown' || (mode === 'auto' && count >= revealAt)
  if (open) return { show: true, count, fresh }
  if (isOwner) return { show: true, count, fresh, hidden: true }
  return { show: false, count: null, fresh: false }
})
