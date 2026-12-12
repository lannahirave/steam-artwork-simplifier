import { TAU, type VideoType } from '../art'

const { sin, cos, atan, floor } = Math
const ivory = '#fffdf4'

const hind = [
  [-8, 15, -29, 27, -26, 43],
  [-23, 16, -43, 26, -48, 41],
  [-37, 10, -53, 16, -66, 23],
  [-39, 6, -55, 7, -70, 5],
  [-24, 12, -46, 14, -54, 25],
  [-6, 14, -25, 23, -25, 34],
  [5, 12, -9, 25, 7, 33],
  [3, 15, -10, 28, 1, 42],
]
const fore = [
  [10, 15, 20, 27, 11, 24],
  [14, 14, 34, 24, 26, 28],
  [25, 13, 46, 19, 52, 23],
  [33, 6, 54, 9, 65, 11],
  [28, 14, 43, 29, 49, 37],
  [17, 18, 22, 36, 27, 43],
  [5, 18, 1, 35, 5, 42],
  [0, 15, -9, 29, -7, 33],
]

function pose(keys: number[][], beat: number) {
  const step = floor(beat)
  const mix = beat - step
  const key = (offset: number) => keys[(step + offset + keys.length) % keys.length]
  const before = (1 - mix) ** 3 / 6
  const after = mix ** 3 / 6
  const current = (4 - 6 * mix ** 2 + 3 * mix ** 3) / 6
  const next = 1 - before - current - after
  return key(0).map((value, index) =>
    before * key(-1)[index] + current * value + next * key(1)[index] + after * key(2)[index],
  )
}

function rope(position: number) {
  const wave = TAU * position / 960
  return 226 - 45 * cos(wave) - 28 * cos(2 * wave + 0.7) + 10 * sin(3 * wave)
}

export const chase: VideoType = {
  id: 'chase',
  fps: 60,
  create() {
    const butterflyBlue = getComputedStyle(document.documentElement).getPropertyValue('--apple-blue').trim() || '#0071e3'
    return {
      draw(ctx, width, height, time) {
        const cycle = (time % 12) / 12
        const phase = TAU * cycle
        const depth = cos(phase)
        const scale = 1.11 + 0.69 * depth
        const travel = 1920 * cycle + 153 * sin(phase) - 128
        const center = 251 + 87 * sin(phase - 0.4) + 24 * sin(3 * phase)
        const terrain = (left: number) => rope(left - center + travel) + 23 * depth
        const slope = atan((terrain(center + 3) - terrain(center - 3)) / 6)
        const beat = cycle * 24 * 8
        const stride = beat * TAU / 8
        const stretch = cos(stride - 2.4)
        const jump = Math.max(0, cos(3 * phase + 0.5)) ** 16
        const rise = 42 + 6 * stretch ** 2 + 2.5 * stretch + 16 * jump
        ctx.save()
        ctx.scale(width / 640, height / 360)
        ctx.fillStyle = '#000'
        ctx.fillRect(0, 0, 640, 360)
        ctx.lineJoin = ctx.lineCap = 'round'
        ctx.strokeStyle = ivory
        ctx.lineWidth = 1.6
        ctx.beginPath()
        for (let left = -2; left <= 644; left += 4) ctx.lineTo(left, terrain(left))
        ctx.stroke()

        const fill = ctx.fill.bind(ctx)
        const shape = (path: string, color = ivory) => {
          ctx.fillStyle = color
          fill(new Path2D(path))
        }
        ctx.save()
        ctx.translate(center, terrain(center))
        ctx.rotate(slope * 0.87)
        ctx.scale(scale, scale)
        ctx.translate(0, -rise)
        ctx.rotate(-0.055 * sin(stride) - 0.12 * jump)
        const rump = -20 - 4 * stretch
        const shoulder = 19 + 3 * stretch
        const leg = (rear: boolean, far: boolean) => {
          const [knee, bend, ankle, wrist, toe, foot] = pose(rear ? hind : fore, beat + (far ? 0.94 : 0))
          const root = rear ? rump : shoulder
          ctx.strokeStyle = far ? '#93939b' : ivory
          ctx.lineWidth = rear ? 10 : 7
          ctx.beginPath()
          ctx.moveTo(root, 0)
          ctx.lineTo(knee, bend)
          ctx.stroke()
          ctx.lineWidth = 4.5
          ctx.beginPath()
          ctx.moveTo(knee, bend)
          ctx.lineTo(ankle, wrist)
          ctx.lineTo(toe, foot - 2)
          ctx.lineTo(toe + 4, foot - 1)
          ctx.stroke()
        }
        leg(true, true)
        leg(false, true)
        const flick = 7 * sin(stride - 0.55) + 6 * sin(phase * 5)
        shape(`M${rump} -9 C-46 -15 -54 ${6 + flick} -81 ${-7 + flick}
          C-62 ${14 + flick} -44 -4 ${rump} -2Z`)
        const arch = -14 + 5 * stretch
        shape(`M${rump - 8} 3 C${rump - 15} -20 -7 ${arch} 8 -12
          Q22 -11 29 -23 L39 -14 C32 -9 33 8 21 11
          C9 15 -2 1 -15 8 Q${rump - 6} 12 ${rump - 8} 3Z`)
        leg(true, false)
        leg(false, false)
        ctx.translate(34, -20 + 1.8 * sin(stride + 0.7))
        ctx.rotate(-0.08 - 0.2 * jump + 0.05 * sin(stride))
        shape('M-11 0 Q-8 -13 4 -11 Q9 -10 12 -5 L25 -3 Q26 1 21 4 L11 5 L19 7 Q15 11 5 8 L-5 12Z')
        shape('M6 -5 q3 -2 4 0 q-2 3 -4 0 M22 -3 l4 0 -2 3Z', '#090909')
        const ear = -8 + 5 * sin(stride - 0.8)
        shape(`M0 -9 Q-7 -12 -24 ${ear} Q-17 ${ear + 10} -8 0Z`, ivory)
        shape(`M-1 -8 Q-9 -7 -19 ${ear + 2} Q-10 3 -1 -4Z`, '#121216')
        ctx.restore()

        const lead = (97 + 9 * sin(5 * phase) - 11 * jump) * scale
        const altitude = (84 + 10 * sin(7 * phase) + 6 * sin(13 * phase) + 12 * jump) * scale
        const butterfly = center + lead * cos(slope) + altitude * sin(slope * 0.7)
        const flight = terrain(center) + lead * sin(slope * 0.87) - altitude * cos(slope)
        ctx.translate(butterfly, Math.max(26, flight))
        ctx.rotate(0.35 * sin(11 * phase) + 0.35)
        ctx.scale(scale, scale)
        for (const side of [-1, 1]) {
          ctx.save()
          ctx.scale(side * (0.53 + 0.42 * cos(64 * phase)), 1)
          shape('M0 2C2 -7 12 -14 11 -7Q11 -1 5 1C13 5 5 11 0 3Z', butterflyBlue)
          ctx.restore()
        }
        ctx.restore()
      },
    }
  },
}
