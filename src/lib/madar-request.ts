import { createHash } from 'node:crypto'

// A browser cannot set Fetch Metadata or send cross-origin JSON without preflight.
// Reject sibling origins too; only use the configured origin for older clients.
export function sameOriginJSON(request: Request) {
  const type = request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase()
  const site = request.headers.get('sec-fetch-site')
  const origin = request.headers.get('origin')
  if (type !== 'application/json' || !origin || origin === 'null') return false
  if (site) return site === 'same-origin'
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? request.url).origin === origin
  } catch {
    return false
  }
}

// This is a bounded per-runtime throttle, not a distributed quota. Payload's
// existing account lockout separately protects accounts across runtimes.
const buckets = new Map<string, number>()
let windowEnd = 0
let total = 0
export function loginRetryAfter(email: string, now = Date.now()) {
  if (now >= windowEnd) {
    windowEnd = now + 60_000
    total = 0
    buckets.clear()
  }
  const key = createHash('sha256').update(email).digest('hex')
  const attempts = buckets.get(key) ?? 0
  if (attempts >= 5 || total >= 120) return Math.ceil((windowEnd - now) / 1000)
  buckets.set(key, attempts + 1)
  total++
  return 0
}
