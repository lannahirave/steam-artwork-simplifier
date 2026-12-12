import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const [target = '--local', ...extra] = process.argv.slice(2)
if (extra.length || !['--local', '--beta', '--prod'].includes(target)) {
  throw new Error('Usage: npm run sketches:publish -- [--local|--beta|--prod]')
}
const bucket = 'steam-artwork-sketches' + (target === '--prod' ? '' : '-beta')
const mode = target === '--local' ? '--local' : '--remote'
const names = ['chase', 'vanish', 'fisherman', 'whale', 'surfer', 'echoes', 'midnight']
const staging = mkdtempSync(join(tmpdir(), 'studio-sketches-'))

function transfer(action, key, file, ...options) {
  execFileSync(process.execPath, [
    'node_modules/wrangler/bin/wrangler.js', 'r2', 'object', action,
    `${bucket}/sketches/${key}`, mode, '--file', file, ...options,
  ], { stdio: 'inherit' })
}

try {
  const manifest = {}
  for (const name of names) {
    for (const ext of ['png', 'gif']) {
      const file = `${name}.${ext}`
      const bytes = readFileSync(join('public/sketches', file))
      const signature = ext === 'gif' ? '47494638' : '89504e470d0a1a0a'
      if (!bytes.subarray(0, 8).toString('hex').startsWith(signature)) throw new Error(`Invalid ${file}`)
      const hash = createHash('sha256').update(bytes).digest('hex')
      const key = `${hash}/${file}`
      const snapshot = join(staging, file)
      const download = `${snapshot}.check`
      writeFileSync(snapshot, bytes)
      transfer('put', key, snapshot, '--content-type', `image/${ext}`)
      transfer('get', key, download)
      if (!readFileSync(download).equals(bytes)) throw new Error(`Verification failed: ${file}`)
      manifest[file] = hash
    }
  }
  const index = join(staging, 'manifest.json')
  writeFileSync(index, JSON.stringify(manifest))
  transfer('put', 'manifest.json', index, '--content-type', 'application/json')
  console.log(`Published ${Object.keys(manifest).length} verified files to ${bucket} (${mode})`)
} finally {
  rmSync(staging, { recursive: true, force: true })
}
