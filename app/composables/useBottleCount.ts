/**
 * How many messages in bottles are out at sea (published, in the guestbook).
 * Client-only and shared by key, so the hero button and the home teaser make
 * one request between them. 0 while loading or if the request fails.
 */
export function useBottleCount() {
  const { data } = useFetch('/api/bottles', {
    key: 'bottle-count',
    server: false,
    lazy: true,
    pick: ['total'],
  })
  return computed(() => data.value?.total ?? 0)
}
