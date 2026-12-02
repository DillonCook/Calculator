export const dealReviewFocusOptions = ['Offer price', 'Income & expenses', 'Strategy fit', 'Other'] as const;

export async function getDealReviewAvailability(signal: AbortSignal) {
  const response = await fetch('/api/deal-review', { signal, cache: 'no-store' });
  return response.ok && (await response.json())?.enabled === true;
}
