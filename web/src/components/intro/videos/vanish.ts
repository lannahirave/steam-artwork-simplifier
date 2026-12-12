import { TAU, type VideoType } from '../art'

const { sin, cos, exp, PI } = Math
const chalk = '#fffdf6'
const count = 480
const clamp = (value: number) => Math.min(1, Math.max(0, value))
function smooth(value: number) {
  const amount = clamp(value)
  return amount * amount * (3 - 2 * amount)
}

const lyrics = [
  ['I CANNOT VANISH,', 'YOU WILL NOT SCARE ME'],
  ['TRY TO GET THROUGH IT,', 'TRY TO BOUNCE TO IT'],
  ['YOU WERE NOT THINKING', 'THAT I WILL NOT DO IT'],
  ["THEY BE LOVIN' SOMEONE", "AND I'M ANOTHER STORY"],
  ['TAKE THE NEXT TICKET,', 'GET THE NEXT TRAIN'],
  ['WHY WOULD I DO IT? HAVE YOU EVER', 'THINK THAT I CANNOT VANISH?'],
]

const outlines = [
  '',
  'M-12 167H156C206 167 215 137 246 130Q276 94 330 111Q356 126 377 103Q325 92 302 57Q349 58 386 87Q353 58 346 37Q382 47 406 87Q434 81 451 112Q454 125 416 124Q407 139 387 140C409 149 456 133 474 147Q482 159 456 157Q389 177 353 149Q324 160 296 149Q264 160 235 156L190 185Q168 192 179 178L233 140Q221 116 242 120Q258 123 248 135C249 173 269 185 318 184S431 167 505 167H652',
  'M-12 167C120 167 164 203 259 177L225 203L283 182L300 149C246 140 186 96 157 27Q222 79 286 89Q317 95 330 133Q345 91 376 77Q451 43 480 20Q454 89 378 137Q409 114 428 135L448 141L426 146Q392 166 345 160Q309 183 275 193C388 214 435 167 652 167',
  'M-12 167C140 167 158 24 235 33Q272 35 278 77Q281 91 275 99C270 109 294 126 308 137Q316 147 292 147Q283 150 297 157Q307 162 310 168L292 170Q313 173 304 179Q297 183 286 181Q278 184 285 198Q294 225 263 222Q238 218 222 239C266 256 374 256 418 239Q402 218 377 222Q346 225 355 198Q362 184 354 181Q343 183 336 179Q327 173 348 170L330 168Q333 162 343 157Q357 150 348 147Q324 147 332 137C346 126 370 109 365 99Q359 91 362 77Q368 35 405 33C482 24 500 167 652 167',
  'M-12 167C74 167 137 108 213 108H354L329 77H282L338 77L364 108H409Q449 108 480 137L543 186Q555 201 508 201H157Q126 201 156 187H484L436 149Q421 136 391 136H179Q141 136 126 157C101 198 308 225 442 206Q555 190 652 167',
  'M-12 167C142 167 173 167 200 142Q320 24 440 142Q465 167 493 167Q466 168 440 153Q320 264 200 153Q175 167 147 167Q175 167 200 142Q320 24 440 142Q469 169 652 167',
]

function sample(data: string) {
  const curve = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  curve.setAttribute('d', data)
  const length = curve.getTotalLength()
  return Array.from({ length: count + 1 }, (_, index) => curve.getPointAtLength(length * index / count))
}

function drawInk(ctx: CanvasRenderingContext2D, data: string, width = 2) {
  ctx.lineWidth = width
  ctx.stroke(new Path2D(data))
}

function details(ctx: CanvasRenderingContext2D, scene: number, time: number, strength: number, motion: number) {
  ctx.save()
  ctx.globalAlpha = smooth((strength - 0.82) / 0.18)
  const dot = (left: number, top: number, radius: number) => {
    ctx.beginPath()
    ctx.arc(left, top, radius, 0, TAU)
    ctx.fill()
  }
  if (scene === 1) {
    dot(427 + 107 * 0.14 * cos(time * TAU), 103 + motion, 3)
    drawInk(ctx, `M${210 + motion} ${108 + motion}q-30 -2 -54 4M194 ${131 + motion}l-76 6M242 ${196 + motion}h-48`)
  } else if (scene === 2) {
    dot(417, 135, 2)
    for (const side of [-1, 1]) {
      for (let feather = 0; feather < 4; feather++) {
        const offset = feather * 11
        drawInk(ctx, `M${327 + side * (60 + offset)} ${117 - offset / 2 + motion * 0.33}q${side * 27} -11 ${side * 48} ${-34 + motion * 0.42}`, 1.4)
      }
    }
  } else if (scene === 3) {
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.translate(320, 0)
      ctx.scale(side, 1)
      ctx.translate(motion, 0)
      drawInk(ctx, 'M57 92Q77 105 102 89M71 99l5 8M84 98l8 7M97 93l9 5M49 73Q76 56 105 73M46 144q3 -5 10 0', 2.4)
      ctx.restore()
    }
  } else if (scene === 4) {
    for (let windowIndex = 0; windowIndex < 7; windowIndex++) {
      ctx.fillRect(188 + motion + windowIndex * 30, 151, 20, 12)
    }
    drawInk(ctx, `M${417 + motion} 124l28 6 50 39 -44 -27Z`)
    for (let mark = 0; mark < 21; mark++) {
      const left = 710 - (time * (460 + mark % 4 * 120) + mark * 139) % 830
      const top = mark % 2 ? 232 + mark % 5 * 5 : 47 + mark % 6 * 5
      ctx.fillRect(left, top, 18 + mark % 5 * 15, 1.5)
    }
  } else if (scene === 5) {
    const open = 1 - 0.97 * exp(-(((time - 2.21) / 0.1) ** 2))
    ctx.translate(320, 148)
    ctx.scale(1, open)
    ctx.beginPath()
    ctx.moveTo(-120, 0)
    ctx.quadraticCurveTo(0, -119, 120, 0)
    ctx.quadraticCurveTo(0, 112, -120, 0)
    ctx.clip()
    ctx.translate(32 * Math.tanh(5 * sin(time * 2.35)), 0)
    dot(0, 0, 49)
    ctx.fillStyle = '#000'
    dot(0, 0, 30 + 7 * sin(time * 4))
    ctx.fillStyle = chalk
    dot(-15, -16, 8)
    dot(-4, -26, 3)
  }
  ctx.restore()
}

function caption(ctx: CanvasRenderingContext2D, scene: number, local: number) {
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '26px "Franklin Gothic Demi Cond", Impact, sans-serif'
  ctx.letterSpacing = '1px'
  lyrics[scene].forEach((words, index) => {
    const reveal = smooth((local - index * 0.58) / 0.35)
    ctx.globalAlpha = reveal * (1 - smooth((local - 3.63) / 0.37))
    ctx.fillText(words, 320, 283 + 30 * index + 7 * (1 - reveal), 575)
  })
  ctx.restore()
}

export const vanish: VideoType = {
  id: 'vanish',
  fps: 50,
  create() {
    const shapes = new Map<number, DOMPoint[]>()
    return {
      draw(ctx, width, height, time) {
        const clock = (time + 1.42) % 24
        const scene = Math.floor(clock / 4)
        const local = clock % 4
        const phase = clock * TAU / 24
        const beat = clock * PI * 4
        const strength = scene === 0 ? 0 : smooth((local - 0.12) / 0.86) * (1 - smooth((local - 3.02) / 0.95))
        if (strength && !shapes.has(scene)) shapes.set(scene, sample(outlines[scene]))
        const shape = shapes.get(scene)
        const motion = [0, -33 * sin(local * PI) ** 2, 28 + 40 * sin(local * 6), 7 * cos(local * 2.8), 85 * (local - 2), 0][scene]
        const pulse = (0.5 + 0.5 * cos(beat)) ** 4
        const heart = 0.5 + 0.33 * sin(phase * 9)
        ctx.save()
        ctx.scale(width / 640, height / 360)
        ctx.fillStyle = '#000'
        ctx.fillRect(0, 0, 640, 360)
        ctx.strokeStyle = ctx.fillStyle = chalk
        ctx.lineJoin = ctx.lineCap = 'round'
        for (const layer of [-1, 1]) {
          ctx.beginPath()
          for (let index = 0; index <= count; index++) {
            const ratio = index / count
            const left = ratio * 664 - 12
            const wave = ratio * TAU
            const envelope = exp(-(((ratio - heart) * 6) ** 2))
            const bass = sin(wave * 3 - phase * 25) * (16 + pulse * 17)
            const treble = sin(wave * 8 + phase * 37) * (21 + pulse * 14) + 10 * sin(wave * 17 - phase * 62)
            const top = 153 + sin(wave / 2) ** 2 * (bass + treble * envelope) * layer * 1.32
            let targetLeft = left
            let targetTop = top
            if (shape && strength) {
              const point = shape[index]
              targetLeft = point.x
              targetTop = point.y
              const edge = smooth(Math.min(point.x, 640 - point.x) / 118)
              if (scene === 1) {
                targetTop += motion * edge
                targetLeft += (point.x - 320) * 0.14 * cos(local * TAU) * edge
              } else if (scene === 2) {
                targetTop += motion * clamp((144 - point.y) / 110)
              } else if (scene === 3) {
                targetLeft += motion * Math.tanh((point.x - 320) / 6) * edge
              } else if (scene === 4) {
                targetLeft += motion * smooth(Math.min(point.x, 640 - point.x) / 150)
              } else if (scene === 5) {
                targetTop += (148 - point.y) * 0.97 * exp(-(((local - 2.21) / 0.1) ** 2)) * edge
              }
              targetTop += (1 - edge) * sin(wave * 13 + beat) * 7 * layer
            }
            const blend = smooth(strength + 0.16 * sin(wave - phase * 6) * sin(strength * PI))
            const twist = 42 * sin(blend * PI) * sin(2 * wave + beat * 0.5)
            ctx.lineTo(left + (targetLeft - left) * blend, top + (targetTop - top) * blend + twist)
          }
          ctx.lineWidth = layer < 0 ? 1.25 : 3.1
          ctx.stroke()
        }
        if (strength > 0.82) details(ctx, scene, local, strength, motion)
        caption(ctx, scene, local)
        ctx.restore()
      },
    }
  },
}
