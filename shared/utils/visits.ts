/** Response of POST /api/visits */
export interface VisitsResponse {
  /** render the counter at all */
  show: boolean
  /** null when hidden, so the number can't be read from the network tab */
  count: number | null
  /** this request added a new visitor */
  fresh: boolean
  /** owner only: the public can't see it yet */
  hidden?: boolean
}
