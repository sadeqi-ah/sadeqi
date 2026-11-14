import type { VisitsResponse } from '#shared/utils/visits'

/** Shared visitor-counter state. Filled once per page load by plugins/visits.client.ts. */
export function useVisitors() {
  return useState<VisitsResponse | null>('visitors', () => null)
}
