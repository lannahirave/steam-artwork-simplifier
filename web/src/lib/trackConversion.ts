// Fire-and-forget aggregate conversion counter.
// Posts an empty request to the Cloudflare Worker stats route, which stores only
// integer counters (total and per-day). Nothing identifying is sent, no
// response is read, and failures are swallowed: stats must never affect
// the conversion flow.
//
// sendBeacon cannot set headers, so this uses fetch with keepalive (which
// still survives page unload) to send the CONVERSION_HEADER marker that the
// Worker requires. Crawlers and scripted hits that skip it are not counted.

export const CONVERSION_HEADER = 'X-Conversion'

export function trackConversionComplete(): void {
  if (import.meta.env.DEV) {
    return
  }
  if (typeof fetch !== 'function') {
    return
  }
  try {
    fetch('/api/track', {
      method: 'POST',
      keepalive: true,
      headers: { [CONVERSION_HEADER]: '1' },
    }).catch(() => {
      // Best-effort only.
    })
  } catch {
    // Best-effort only.
  }
}
