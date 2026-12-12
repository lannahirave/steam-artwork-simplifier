import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'

const masters = join(tmpdir(), 'studio-sketch-masters')
const output = 'public/sketches'
const durations = { chase: 12, vanish: 24, fisherman: 12, whale: 14, surfer: 10, echoes: 16, midnight: 16 }
await Promise.all([masters, output].map(folder => mkdir(folder, { recursive: true })))

function encode(args) {
  const child = spawn('ffmpeg', ['-loglevel', 'error', '-y', ...args], { stdio: ['pipe', 'inherit', 'inherit'] })
  const done = once(child, 'close').then(([code]) => {
    if (code !== 0) throw new Error(`FFmpeg exited with ${code}`)
    return code
  })
  return { input: child.stdin, done }
}

const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.goto(process.env.STUDIO_URL ?? 'http://127.0.0.1:5173/en')
  for (const [id, seconds] of Object.entries(durations)) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(id)) continue
    const fps = id === 'chase' || id === 'vanish' ? 50 : 25
    const video = join(masters, `${id}.mkv`)
    const render = await page.evaluateHandle(async name => {
      const { createVideo, pickVideo } = await import('/src/components/intro/videos/index.ts')
      const choice = pickVideo(undefined, name)
      if (choice.type.id !== name) throw new Error(`Unknown sketch: ${name}`)
      const scene = createVideo(choice)
      const canvas = document.createElement('canvas')
      canvas.width = 640
      canvas.height = 360
      const ctx = canvas.getContext('2d')
      return time => {
        scene.draw(ctx, canvas.width, canvas.height, time)
        return canvas.toDataURL().split(',')[1]
      }
    }, id)
    const encoder = encode(['-f', 'image2pipe', '-framerate', String(fps), '-i', '-', '-c:v', 'ffv1', video])
    for (let frame = 0; frame < seconds * fps; frame++) {
      const data = await render.evaluate((draw, time) => draw(time), frame / fps)
      if (!encoder.input.write(Buffer.from(data, 'base64'))) await once(encoder.input, 'drain')
    }
    encoder.input.end()
    await encoder.done
    await render.dispose()
    await encode(['-i', video, '-frames:v', '1', `${output}/${id}.png`]).done
    const palette = 'split[frames][colors];[colors]palettegen=max_colors=48[pal];[frames][pal]paletteuse=dither=none:diff_mode=rectangle'
    await encode(['-i', video, '-filter_complex', palette, '-loop', '0', `${output}/${id}.gif`]).done
    console.log(`Rendered ${video} and ${output}/${id}.gif`)
  }
} finally {
  await browser.close()
}
