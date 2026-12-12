export interface SketchBucket {
  get(key: string): Promise<{ body: ReadableStream<Uint8Array>; size: number; text(): Promise<string> } | null>
}

const sketchPath = /^\/sketches\/(?:([a-f0-9]{64})\/)?((?:chase|vanish|fisherman|whale|surfer|echoes|midnight)\.(gif|png))$/

export async function serveSketch(request: Request, path: string, bucket: SketchBucket) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } })
  }
  const match = sketchPath.exec(path)
  if (!match) return new Response(null, { status: 404 })
  const [, hash, file, extension] = match
  if (!hash) {
    const index = await bucket.get('sketches/manifest.json')
    const version = index && JSON.parse(await index.text())[file]
    if (typeof version !== 'string' || !/^[a-f0-9]{64}$/.test(version)) {
      return new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store' } })
    }
    return new Response(null, {
      status: 302,
      headers: { Location: `/sketches/${version}/${file}`, 'Cache-Control': 'public, max-age=60' },
    })
  }
  const object = await bucket.get(`sketches/${hash}/${file}`)
  if (!object) return new Response(null, { status: 404 })
  const headers = { ETag: `"${hash}"`, 'Cache-Control': 'public, max-age=31536000, immutable' }
  const unchanged = request.headers.get('If-None-Match') === headers.ETag
  if (unchanged || request.method === 'HEAD') await object.body.cancel()
  if (unchanged) return new Response(null, { status: 304, headers })
  return new Response(request.method === 'HEAD' ? null : object.body, {
    headers: { ...headers, 'Content-Type': `image/${extension}`, 'Content-Length': String(object.size) },
  })
}
