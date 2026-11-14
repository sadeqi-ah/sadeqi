/**
 * Visitor counter storage: a D1 database on Cloudflare (binding STATS), a
 * SQLite file in .data for local dev. Separate from the @nuxt/content database
 * on purpose, since that one is rebuilt on every deploy.
 *
 * UPDATE … RETURNING is atomic, so concurrent visitors are never lost (KV
 * can't do that). Tables are created lazily on first use.
 */
let ready: Promise<void> | null = null

function db() {
  return useDatabase('stats')
}

function init() {
  return (ready ??= (async () => {
    const d = db()
    // one statement per call: D1's exec() takes one statement per line
    await d.exec('CREATE TABLE IF NOT EXISTS counter (id TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)')
    await d.exec(`INSERT OR IGNORE INTO counter (id, n) VALUES ('visitors', 0)`)
    await d.exec('CREATE TABLE IF NOT EXISTS seen (hash TEXT PRIMARY KEY, day TEXT NOT NULL)')
  })().catch((e) => {
    ready = null // retry on the next request
    throw e
  }))
}

/** current total */
export async function readVisits(): Promise<number> {
  await init()
  const row = await db().prepare(`SELECT n FROM counter WHERE id = 'visitors'`).get() as { n: number } | undefined
  return row?.n ?? 0
}

/** count one visitor unless this hash was already seen today; returns the total and whether it grew */
export async function hitVisit(hash: string, day: string): Promise<{ count: number, fresh: boolean }> {
  await init()
  const d = db()
  const inserted = await d.prepare('INSERT OR IGNORE INTO seen (hash, day) VALUES (?, ?) RETURNING hash').all(hash, day)
  if (!inserted.length) return { count: await readVisits(), fresh: false }

  const row = await d.prepare(`UPDATE counter SET n = n + 1 WHERE id = 'visitors' RETURNING n`).get() as { n: number }

  // housekeeping: roughly 1 in 50 new visitors clears out old hashes
  if (Math.random() < 0.02) {
    await d.prepare(`DELETE FROM seen WHERE day < date('now', '-2 day')`).run()
  }
  return { count: row.n, fresh: true }
}
