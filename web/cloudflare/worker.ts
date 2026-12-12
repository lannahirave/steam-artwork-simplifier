import { handleStats, isStatsPath, type StatsEnv } from './stats'
import { serveSketch, type SketchBucket } from './sketches'

interface Env extends StatsEnv {
  SKETCHES?: SketchBucket
  ASSETS: {
    fetch: (request: Request) => Promise<Response>
  }
  /** Origin of the SteamCanvas profile preview, the only site allowed to embed /bridge/. */
  PROFILE_PREVIEW_ORIGIN?: string
  /** "true" on the beta deployment, so search engines skip it. */
  ROBOTS_NOINDEX?: string
}

const DEFAULT_PROFILE_PREVIEW_ORIGIN = 'https://previewartwork.lannahirave.com'

/** Served instead of public/robots.txt on the beta deployment, so crawlers skip all of it. */
export const BETA_ROBOTS_TXT = `# Steam Artwork Studio beta (pre-release copy). Not for search engines.
# The public site is https://artworkstudio.lannahirave.com
User-agent: *
Disallow: /
`

// 'wasm-unsafe-eval' compiles the FFmpeg and gifski WASM; blob: covers the hash-checked
// FFmpeg core that the conversion worker imports from a blob URL; cdn.jsdelivr.net is
// where that core is downloaded from (see src/workers/ffmpeg.worker.ts).
export function contentSecurityPolicy(previewOrigin: string): string {
  return [
    "default-src 'self'",
    "script-src 'self' 'wasm-unsafe-eval' blob:",
    "worker-src 'self' blob:",
    "connect-src 'self' blob: https://cdn.jsdelivr.net",
    "img-src 'self' blob: data:",
    "media-src 'self' blob:",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    // The Library tab embeds SteamCanvas's /bridge/ page to manage the artwork saved there.
    `frame-src ${previewOrigin}`,
    "frame-ancestors 'none'",
  ].join('; ')
}

const SECURITY_HEADERS: Record<string, string> = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
}

export function isBridgePath(pathname: string): boolean {
  return pathname === '/bridge' || pathname.startsWith('/bridge/')
}

/**
 * Headers for /bridge/, the page SteamCanvas embeds to receive the GIFs saved for a profile preview
 * (src/bridge/main.ts). Only the preview's origin may frame it, so X-Frame-Options is left out
 * (it cannot name an origin). It needs no cross-origin isolation, so COOP and COEP are left out too.
 */
export function bridgeHeaders(previewOrigin: string): Record<string, string> {
  return {
    'Content-Security-Policy': [
      "default-src 'none'",
      "script-src 'self'",
      "base-uri 'none'",
      "form-action 'none'",
      `frame-ancestors ${previewOrigin}`,
    ].join('; '),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'no-store',
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url)
    const response = pathname === '/robots.txt' && env.ROBOTS_NOINDEX === 'true'
      ? new Response(BETA_ROBOTS_TXT, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
      : isStatsPath(pathname)
        ? await handleStats(request, env)
        : env.SKETCHES && pathname.startsWith('/sketches/')
          ? await serveSketch(request, pathname, env.SKETCHES)
          : await env.ASSETS.fetch(request)
    const headers = new Headers(response.headers)
    const bridge = isBridgePath(pathname)
    const previewOrigin = env.PROFILE_PREVIEW_ORIGIN || DEFAULT_PROFILE_PREVIEW_ORIGIN
    const securityHeaders = bridge
      ? bridgeHeaders(previewOrigin)
      : { ...SECURITY_HEADERS, 'Content-Security-Policy': contentSecurityPolicy(previewOrigin) }

    for (const [name, value] of Object.entries(securityHeaders)) {
      headers.set(name, value)
    }
    if (bridge) {
      // public/_headers adds these to every asset; the bridge must not be cross-origin isolated.
      headers.delete('Cross-Origin-Opener-Policy')
      headers.delete('Cross-Origin-Embedder-Policy')
      headers.delete('X-Frame-Options')
    }
    if (env.ROBOTS_NOINDEX === 'true') {
      headers.set('X-Robots-Tag', 'noindex, nofollow')
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    })
  },
}
