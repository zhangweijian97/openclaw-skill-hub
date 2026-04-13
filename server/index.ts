import Fastify from 'fastify'
import cors from '@fastify/cors'
import fastifyStatic from '@fastify/static'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'
import { skillRoutes } from './routes.js'
import { fullScan } from './scanner.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = Fastify({ logger: false })

await app.register(cors, { origin: true })
await app.register(skillRoutes)

// Health check
app.get('/api/health', async () => ({ status: 'ok' }))

// Serve built frontend static files (production mode)
const candidates = [
  path.resolve(__dirname, '../web'),          // dist/server/ → dist/web/
  path.resolve(__dirname, '../../dist/web'),   // server/ → project/dist/web/
  path.resolve(process.cwd(), 'dist/web'),     // cwd/dist/web/
]

const staticRoot = candidates.find((p) => {
  try {
    return (
      fs.existsSync(path.join(p, 'index.html')) &&
      fs.existsSync(path.join(p, 'assets'))
    )
  } catch {
    return false
  }
})

if (staticRoot) {
  await app.register(fastifyStatic, {
    root: staticRoot,
    prefix: '/',
    wildcard: false,
  })

  // SPA fallback
  app.setNotFoundHandler((req, reply) => {
    if (req.url.startsWith('/api')) {
      reply.status(404).send({ error: 'Not found' })
      return
    }
    reply.sendFile('index.html')
  })
}

if (!staticRoot) {
  console.warn(
    '\n\x1b[33m⚠️  Frontend build not found. Running in API-only mode.\x1b[0m',
  )
  console.warn(
    '   Looked in:\n   - ' + candidates.join('\n   - '),
  )
  console.warn('   Run `npm run build` in the package directory.\n')
}

async function listenWithRetry(startPort: number): Promise<number> {
  const maxAttempts = 5
  for (let i = 0; i < maxAttempts; i++) {
    const port = startPort + i
    try {
      await app.listen({ port, host: '127.0.0.1' })
      return port
    } catch (err: any) {
      if (err?.code === 'EADDRINUSE' && i < maxAttempts - 1) {
        console.warn(`\x1b[33m⚠️  Port ${port} in use, trying ${port + 1}...\x1b[0m`)
        continue
      }
      throw err
    }
  }
  throw new Error(`All ports ${startPort}-${startPort + maxAttempts - 1} in use`)
}

const basePort = parseInt(process.env.PORT || '3457')

try {
  const actualPort = await listenWithRetry(basePort)
  const url = `http://localhost:${actualPort}`

  // Run initial scan
  let scanSummary = ''
  try {
    const result = await fullScan()
    const paths = result.scannedPaths
    const foundPaths = paths.filter((p) => p.count > 0)
    scanSummary =
      `\x1b[32m✅ Found ${result.stats.total} skills\x1b[0m ` +
      `(${foundPaths.length}/${paths.length} locations, ${result.durationMs}ms)`
    if (result.stats.total === 0) {
      scanSummary += '\n\x1b[33m⚠️  No skills found. Run `curl ' + url + '/api/debug` to see scanned paths.\x1b[0m'
    }
  } catch (e: any) {
    scanSummary = `\x1b[31m❌ Initial scan failed: ${e?.message || e}\x1b[0m`
  }

  console.log(`\n🚀 OpenClaw Skill Hub running at \x1b[36m${url}\x1b[0m`)
  if (staticRoot) {
    console.log(`🌐 Web UI:   \x1b[36m${url}\x1b[0m`)
  }
  console.log(`🔍 Debug:    \x1b[36m${url}/api/debug\x1b[0m`)
  console.log(scanSummary)
  console.log(`\x1b[90m💡 下次启动直接敲: \x1b[0m\x1b[36mopenclaw-skill-hub\x1b[0m\x1b[90m  (或访问 ${url})\x1b[0m\n`)

  if (staticRoot && process.env.SKILL_HUB_NO_OPEN !== '1') {
    const { exec } = await import('child_process')
    const cmd = process.platform === 'darwin' ? 'open'
              : process.platform === 'win32' ? 'start'
              : 'xdg-open'
    exec(`${cmd} ${url}`, () => {})
  }
} catch (err) {
  console.error('\x1b[31m❌ Failed to start server:\x1b[0m', err)
  process.exit(1)
}
