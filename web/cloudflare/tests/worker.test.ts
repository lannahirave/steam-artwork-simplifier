// @vitest-environment node
import { describe, expect, it } from 'vitest'
import worker, { BETA_ROBOTS_TXT, bridgeHeaders, isBridgePath } from '../worker'

type WorkerEnv = Parameters<typeof worker.fetch>[1]

const env = {
  // Like public/_headers, the assets binding adds COOP and COEP to every file.
  ASSETS: {
    fetch: async () =>
      new Response('<!doctype html>', {
        headers: {
          'Content-Type': 'text/html',
          'Cross-Origin-Opener-Policy': 'same-origin',
          'Cross-Origin-Embedder-Policy': 'require-corp',
        },
      }),
  },
  PROFILE_PREVIEW_ORIGIN: 'https://preview.example.com',
} as unknown as WorkerEnv

const request = (file: string) => new Request(`https://studio.example.com/sketches/${file}`)

describe('Home sketches', () => {
  const hash = 'a'.repeat(64)
  const storage = {
    ...env,
    SKETCHES: {
      async get(key: string) {
        const data = key === 'sketches/manifest.json' ? JSON.stringify({ 'chase.gif': hash }) : 'GIF89a'
        const response = new Response(data)
        return { body: response.body!, size: data.length, text: () => response.text() }
      },
    },
  }

  it('uses static assets until a bucket is bound', async () => {
    const response = await worker.fetch(request('chase.gif'), env)
    expect(await response.text()).toBe('<!doctype html>')
  })

  it('redirects only to verified versions and streams immutable images', async () => {
    const redirect = await worker.fetch(request('chase.gif'), storage)
    expect(redirect.status).toBe(302)
    expect(redirect.headers.get('Location')).toBe(`/sketches/${hash}/chase.gif`)
    const image = await worker.fetch(request(`${hash}/chase.gif`), storage)
    expect(image.headers.get('Content-Type')).toBe('image/gif')
    expect(image.headers.get('Cache-Control')).toContain('immutable')
    expect(await image.text()).toBe('GIF89a')
    expect((await worker.fetch(request('manifest.json'), storage)).status).toBe(404)
    expect((await worker.fetch(request('chase.png'), storage)).status).toBe(503)
  })
})

describe('bridge headers', () => {
  it('matches only the bridge path', () => {
    expect(isBridgePath('/bridge')).toBe(true)
    expect(isBridgePath('/bridge/')).toBe(true)
    expect(isBridgePath('/bridge/index.html')).toBe(true)
    expect(isBridgePath('/bridges')).toBe(false)
    expect(isBridgePath('/')).toBe(false)
  })

  it('lets only the preview origin frame the bridge, without cross-origin isolation', async () => {
    const response = await worker.fetch(new Request('https://studio.example.com/bridge/?id=x'), env)
    const csp = response.headers.get('Content-Security-Policy') ?? ''
    expect(csp).toContain('frame-ancestors https://preview.example.com')
    expect(csp).toContain("default-src 'none'")
    expect(response.headers.get('X-Frame-Options')).toBeNull()
    expect(response.headers.get('Cross-Origin-Embedder-Policy')).toBeNull()
    expect(response.headers.get('Cross-Origin-Opener-Policy')).toBeNull()
  })

  it('keeps the app itself isolated and unframeable', async () => {
    const response = await worker.fetch(new Request('https://studio.example.com/'), env)
    expect(response.headers.get('X-Frame-Options')).toBe('DENY')
    expect(response.headers.get('Cross-Origin-Embedder-Policy')).toBe('require-corp')
    expect(response.headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'")
  })

  it('lets the app frame only the preview origin, for the SteamCanvas saved-artwork bridge', async () => {
    const response = await worker.fetch(new Request('https://studio.example.com/'), env)
    expect(response.headers.get('Content-Security-Policy')).toContain('frame-src https://preview.example.com')
  })

  it('marks the beta deployment noindex, and only that one', async () => {
    const beta = { ...env, ROBOTS_NOINDEX: 'true' } as unknown as WorkerEnv
    const betaResponse = await worker.fetch(new Request('https://studio.example.com/'), beta)
    expect(betaResponse.headers.get('X-Robots-Tag')).toBe('noindex, nofollow')
    const production = await worker.fetch(new Request('https://studio.example.com/'), env)
    expect(production.headers.get('X-Robots-Tag')).toBeNull()
  })

  it('serves a block-everything robots.txt on beta, and the public one elsewhere', async () => {
    const beta = { ...env, ROBOTS_NOINDEX: 'true' } as unknown as WorkerEnv
    const betaRobots = await worker.fetch(new Request('https://studio.example.com/robots.txt'), beta)
    expect(await betaRobots.text()).toBe(BETA_ROBOTS_TXT)
    expect(BETA_ROBOTS_TXT).toContain('Disallow: /\n')
    const production = await worker.fetch(new Request('https://studio.example.com/robots.txt'), env)
    expect(await production.text()).toBe('<!doctype html>')
  })

  it('names the given preview origin', () => {
    expect(bridgeHeaders('https://previewartwork.lannahirave.com')['Content-Security-Policy']).toContain(
      'frame-ancestors https://previewartwork.lannahirave.com',
    )
  })
})
