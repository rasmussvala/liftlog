export function isReviewDataMode(): boolean {
  return import.meta.env.DEV && new URLSearchParams(window.location.search).has('data')
}
