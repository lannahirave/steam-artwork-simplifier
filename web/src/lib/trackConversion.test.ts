// Unit tests for the aggregate conversion counter. It must post an empty
// keepalive request with the X-Conversion marker to /api/track exactly when
// production is running and fetch is available, and never let failures affect
// the conversion flow.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { trackConversionComplete } from './trackConversion'

const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })))

afterEach(() => {
  fetchMock.mockClear()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('trackConversionComplete', () => {
  it('posts a keepalive request with the conversion header in production', () => {
    vi.stubEnv('DEV', false)
    vi.stubGlobal('fetch', fetchMock)

    trackConversionComplete()

    expect(fetchMock).toHaveBeenCalledWith('/api/track', {
      method: 'POST',
      keepalive: true,
      headers: { 'X-Conversion': '1' },
    })
  })

  it('is skipped when development mode is running', () => {
    vi.stubEnv('DEV', true)
    vi.stubGlobal('fetch', fetchMock)

    trackConversionComplete()

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('is skipped when fetch is not available', () => {
    vi.stubEnv('DEV', false)
    vi.stubGlobal('fetch', undefined)

    expect(() => trackConversionComplete()).not.toThrow()
  })

  it('swallows synchronous fetch failures', () => {
    vi.stubEnv('DEV', false)
    vi.stubGlobal(
      'fetch',
      vi.fn(() => {
        throw new Error('fetch failed')
      }),
    )

    expect(() => trackConversionComplete()).not.toThrow()
  })

  it('swallows rejected requests', async () => {
    vi.stubEnv('DEV', false)
    const rejecting = vi.fn(() => Promise.reject(new Error('offline')))
    vi.stubGlobal('fetch', rejecting)

    trackConversionComplete()
    await Promise.resolve()

    expect(rejecting).toHaveBeenCalledTimes(1)
  })
})
