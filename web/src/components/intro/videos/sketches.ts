import { TAU, type VideoType } from '../art'

const { sin, cos, exp, PI } = Math
const white = '#fffdf4'
const black = '#000'
const swell = (phase: number, peak: number, speed: number) => exp(speed * (cos(phase - peak) - 1))

function pen(ctx: CanvasRenderingContext2D) {
  const fill = ctx.fill.bind(ctx)
  return {
    ctx,
    blue: getComputedStyle(document.documentElement).getPropertyValue('--apple-blue').trim() || '#0071e3',
    path(data: string, color = white, weight = 2, interior?: string) {
      const curve = new Path2D(data)
      if (interior) {
        ctx.fillStyle = interior
        fill(curve)
      }
      if (weight) {
        ctx.strokeStyle = color
        ctx.lineWidth = weight
        ctx.stroke(curve)
      }
    },
    dot(left: number, top: number, radius: number, color = white) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(left, top, radius, 0, TAU)
      ctx.fill()
    },
  }
}

function sketch(id: string, duration: number, draw: (tools: ReturnType<typeof pen>, phase: number) => void): VideoType {
  return {
    id,
    fps: 60,
    create() {
      let tools: ReturnType<typeof pen> | undefined
      return {
        draw(ctx, width, height, time) {
          if (tools?.ctx !== ctx) tools = pen(ctx)
          ctx.save()
          ctx.scale(width / 640, height / 360)
          ctx.lineCap = ctx.lineJoin = 'round'
          ctx.fillStyle = black
          ctx.fillRect(0, 0, 640, 360)
          draw(tools, TAU * ((time % duration) / duration))
          ctx.restore()
        },
      }
    },
  }
}

export const fisherman = sketch('fisherman', 12, ({ ctx, path, dot, blue }, phase) => {
  const tug = swell(phase, 3.4, 17) + 0.4 * swell(phase, 2.6, 40)
  for (let star = 1; star <= 48; star++) {
    const left = star * 137 % 630
    const top = star ** 2 * 43 % 215
    const size = 1.1 + 0.65 * sin(phase * 2 + star)
    if (star % 7) dot(left, top, size * 0.65)
    else path(`M${left} ${top - size * 3}v${size * 6}m${-size * 2} ${-size * 3}h${size * 4}`, white, 1)
  }
  const bob = 6 * sin(phase * 2) + 9 * tug
  ctx.save()
  ctx.translate(221, 110 + bob)
  path('M-28 -83 A88 88 0 1 0 86 13 A80 80 0 0 1 -28 -83Z', white, 1, white)
  ctx.translate(68, 32)
  path('M-8 0L-3 -23Q3 -29 8 -19L11 -5L22 -2L24 15L30 17M6 1L16 4L15 20L20 21', white, 4)
  dot(3, -30, 7)
  path('M-9 -34L17 -33M-4 -36Q3 -48 10 -35', white, 3)
  path('M3 -18L14 -11L26 -19', white, 5)
  const tip = 109 + 14 * tug
  const drop = -49 + 34 * tug
  path(`M17 -13Q83 -100 ${tip} ${drop}`, white, 2.5)
  const hook = 118 + 25 * sin(phase * 2) + 44 * tug
  path(`M${tip} ${drop}Q${tip + 7} 42 ${hook} ${103 - bob + 15 * tug}q0 12 -7 4`, white, 1.3)
  ctx.restore()
  for (let row = 0; row < 4; row++) {
    for (let mark = 0; mark < 8; mark++) {
      const left = mark * 87 + 18 * sin(phase + row) - row * 9
      const top = 235 + row * 30 + 4 * sin(phase * 3 + mark)
      path(`M${left} ${top}q16 -5 ${30 + 16 * sin(mark + row)} 0`, white, 1.2)
    }
  }
  ctx.translate(302 + 138 * cos(phase - 3.4), 294 + 16 * sin(phase * 3) - 32 * tug)
  ctx.rotate(-0.2 * cos(phase * 3) - 0.5 * tug)
  const tail = 19 * sin(phase * 8)
  path(`M48 0Q15 -38 -36 -5L-63 ${-21 + tail}Q-55 0 -63 ${21 + tail}L-36 5Q15 36 48 0Z`, blue, 2, blue)
  dot(29, -4, 3, black)
  path('M12 -12Q4 0 12 12M-4 -2l-15 6', black, 2)
})

export const whale = sketch('whale', 14, ({ ctx, path, dot, blue }, phase) => {
  const breach = swell(phase, 2.9, 2.8)
  ctx.save()
  ctx.translate(-310 + 1280 * phase / TAU, 276 - 144 * breach)
  ctx.rotate(0.35 * sin(phase - 2.9) * (1 + breach))
  const tail = 33 * sin(phase * 3)
  path(`M-186 ${tail}C-74 5 -51 -103 120 -74C223 -56 247 -1 184 40C117 88 15 73 -64 31Q-123 3 -186 ${tail + 10}Q-207 ${tail + 54} -265 ${tail + 39}Q-228 ${tail + 10} -197 ${tail + 3}Q-240 ${tail - 8} -244 ${tail - 56}Q-203 ${tail - 41} -186 ${tail}Z`, white, 3, black)
  path('M-20 -44Q-16 -84 12 -99Q15 -72 48 -66M207 -6Q183 29 120 29')
  for (let groove = 0; groove < 6; groove++) {
    path(`M${190 - groove * 12} ${18 + groove * 2}q-19 29 ${-72 - groove * 7} ${38 - groove}`, white, 1.2)
  }
  path(`M55 14Q20 ${65 + tail} -66 ${84 + tail}Q-45 33 12 10`, white, 2, white)
  dot(103, 0, 4)
  dot(104, -1, 1.6, black)
  ctx.restore()
  for (let index = 0; index < 19; index++) {
    const spray = swell(phase, 3.55 + index % 4 * 0.09, 17)
    dot(354 + (index - 9) * 13 * spray, 152 - spray * (30 + index ** 2 % 91), 2.4 * spray)
  }
  const level = (left: number) => 155 + (5 + 9 * breach) * sin(left / 32 - phase * 5) + 3 * sin(left / 15 + phase * 4)
  let water = 'M-4 155'
  for (let left = 0; left <= 644; left += 4) water += `L${left} ${level(left)}`
  path(water, black, 6)
  path(water, white, 1.8)
  ctx.translate(148 + 16 * sin(phase), level(148 + 16 * sin(phase)))
  ctx.rotate(0.12 * cos(phase * 5) - 0.17 * breach)
  path('M-33 -12H34L19 0H-19ZM-3 -65V-19H-27ZM3 -56L28 -19H3Z', white, 1, white)
  dot(0, -68, 5, blue)
})

export const surfer = sketch('surfer', 10, ({ ctx, path, dot, blue }, phase) => {
  const curl = (1 + cos(phase)) / 2
  const left = 342 + 72 * sin(phase)
  const top = 221 + 28 * sin(phase * 3) - 37 * curl
  const crest = 218 - 180 * curl
  const lip = 195 + 228 * curl
  path(`M-2 226C110 227 152 ${crest} ${lip} ${crest}C${lip - 133 * curl} ${crest + 5} ${left - 142 * curl} ${top + 36 * curl} ${left} ${top}S542 224 646 224`, white, 3)
  for (let band = 1; band < 6; band++) {
    ctx.globalAlpha = curl * (1 - band / 8)
    path(`M${12 * band} ${230 + band * 11}Q135 ${crest + band * 14} ${lip - 51 - band * 27} ${crest + band * 9}`, white, 1.4)
  }
  ctx.globalAlpha = 1
  for (let drop = 0; drop < 28; drop++) {
    const age = (phase * 4 / TAU + drop / 28) % 1
    dot(lip + 82 * age, crest - 45 * sin(PI * age) + age * (drop % 7) * 14, 3 * curl * sin(PI * age))
  }
  ctx.translate(left, top - 4 - 47 * swell(phase, 4.65, 16))
  ctx.rotate(0.22 * sin(phase * 3) - 0.48 * swell(phase, 4.45, 16))
  path('M-68 0Q-5 10 69 -8Q49 12 -62 6Z', blue, 3, blue)
  const crouch = 10 * sin(phase * 3)
  path(`M-29 0L-6 -19L-12 ${-35 + crouch}L22 -23L28 -2`, white, 8)
  ctx.translate(-12, -35 + crouch)
  path('M0 0L17 -27', white, 14)
  path(`M-49 ${-12 - crouch}L-18 -26L16 -29L39 -18L64 ${-34 + crouch}`, white, 5)
  dot(23, -42, 9)
})

const replies = [
  ['Do I wanna', 'know?'],
  ['If this feeling', 'flows both ways?'],
  ['Sad to see', 'you go'],
  ['Was sort of hoping', "that you'd stay"],
]

const night = [
  ['Baby we', 'both know'],
  ['That the nights', 'were mainly made for'],
  ['Saying things', "that you can't say"],
  ['tomorrow day'],
]

const ease = (value: number) => 1 - (1 - Math.min(1, Math.max(0, value))) ** 3

function lettering(ctx: CanvasRenderingContext2D, lines: string[], progress: number, style: 'echoes' | 'midnight') {
  ctx.save()
  ctx.direction = 'ltr'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = white
  const condensed = style === 'echoes'
  const words = condensed ? lines.map(line => line.toUpperCase()) : lines
  ctx.font = condensed ? '58px "Franklin Gothic Demi Cond", Impact, sans-serif' : 'italic 62px Garamond, serif'
  ctx.letterSpacing = condensed ? '1.2px' : '0px'
  const widest = Math.max(...words.map(line => ctx.measureText(line).width))
  const scale = Math.min(1, (condensed ? 349 : 464) / widest)
  ctx.translate(320, 122)
  ctx.scale(scale, scale)
  const exit = ease((progress - 0.88) / 0.12)
  words.forEach((text, index) => {
    const enter = ease((progress - index * 0.1) / 0.19)
    ctx.save()
    ctx.globalAlpha *= enter * (1 - exit)
    ctx.translate(0, (index - (lines.length - 1) / 2) * 57 + 21 * (1 - enter - exit))
    ctx.fillText(text, 0, 0)
    ctx.restore()
  })
  ctx.restore()
}

export const echoes = sketch('echoes', 16, ({ ctx, path, dot, blue }, phase) => {
  const cue = (phase * 4 / TAU + 0.32) % 4
  const index = Math.floor(cue)
  const progress = cue - index
  const voice = sin(PI * progress) ** 2
  const direction = index % 2 ? -1 : 1
  const pulse = voice * (0.65 + 0.35 * cos(phase * 28))
  for (const side of [-1, 1]) {
    const speaking = side === -direction ? pulse : 0
    ctx.save()
    ctx.translate(320 + side * (207 - 8 * speaking), 227)
    ctx.scale(-side, 1)
    path(`M-119 -207C-58 -196 -28 -158 -26 -113Q-25 -99 -31 -89
      C-37 -72 -17 -61 -5 -45Q1 -37 -14 -34L-24 -32Q-30 -25 -15 -19
      Q-4 -14 -22 -12Q-10 ${-9 + 5 * speaking} -2 0Q-5 5 -19 6
      Q-8 ${8 + 9 * speaking} -7 ${12 + 9 * speaking}Q-7 ${18 + 9 * speaking} -19 ${20 + 9 * speaking}
      C-33 25 -11 49 -32 60C-49 70 -76 50 -82 75L-93 138`, white, 2.6)
    path('M-80 -104Q-55 -115 -40 -102M-79 -86Q-56 -74 -41 -88L-33 -91M-62 -81l-8 7M-51 -82l-5 6M-32 -42q-10 -5 -13 1', white, 1.8)
    ctx.restore()
  }
  const front = 320 + direction * 200 * (2 * progress - 1)
  for (const layer of [-1, 1]) {
    ctx.beginPath()
    for (let left = 112; left <= 528; left += 2) {
      const envelope = sin(PI * (left - 112) / 416)
      const energy = exp(-(((left - front) / 75) ** 2))
      const wave = sin(left / 13 - phase * 12 * layer) + 0.32 * sin(left / 5 + phase * 20)
      ctx.lineTo(left, 236 + envelope * wave * (4 + 30 * energy * voice) * layer)
    }
    ctx.strokeStyle = layer < 0 ? white : blue
    ctx.lineWidth = layer < 0 ? 1.5 : 3
    ctx.stroke()
  }
  dot(front, 236, 5 * voice, blue)
  lettering(ctx, replies[index], progress, 'echoes')
})

export const midnight = sketch('midnight', 16, ({ ctx, path, dot, blue }, phase) => {
  const cue = (phase * 4 / TAU + 0.32) % 4
  const index = Math.floor(cue)
  const progress = cue - index
  for (let star = 1; star <= 44; star++) {
    const left = (star * 173 + 16 * sin(phase)) % 640
    const top = 14 + (star * 71) % 186
    if (top < 61 || left < 88 || left > 552) dot(left, top, 1 + 0.75 * sin(phase * 3 + star))
  }
  const moon = 320 - 209 * cos(phase)
  const height = 114 - 38 * sin(phase * 2)
  dot(moon, height, 66, blue)
  for (let block = 0; block < 32; block++) {
    const left = block * 21 - 8 + 6 * sin(phase)
    const top = 225 - (block * 73 % 29) - 62 * (Math.abs(left - 320) / 320) ** 3
    path(`M${left} 247V${top}h21V247`, white, 1.3, black)
    if (block % 4 === 0) path(`M${left + 10} ${top}v-18`, white, 1)
    for (let row = 0; row < 3; row++) {
      if ((block + row) % 3) path(`M${left + 5} ${top + 8 + row * 8}h3m5 0h3`, block % 5 ? white : blue, 2)
    }
  }
  path('M0 247H640', white, 2)
  lettering(ctx, night[index], progress, 'midnight')
  for (let row = 0; row < 17; row++) {
    const left = moon + 12 * sin(row * 2 + phase * 5)
    const radius = 65 - row * 2 + 13 * cos(row + phase * 6)
    path(`M${left - radius} ${252 + row * 6}h${radius * 2}`, blue, 2.5)
  }
  ctx.save()
  ctx.globalAlpha = 0.32
  ctx.translate(0, 341)
  ctx.scale(1, -0.46)
  lettering(ctx, night[index], progress, 'midnight')
  ctx.restore()
  for (let row = 0; row < 14; row++) {
    const top = 254 + row * 6
    path(`M0 ${top}Q320 ${top + 5 * sin(row + phase * 5)} 640 ${top}`, black, 3)
  }
})
