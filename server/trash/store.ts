/**
 * Skill Trash (Recycle Bin)
 *
 * Design: Soft delete → ~/.openclaw/skill-hub-trash/<id>/
 *   - Regular directory: entire skill directory is renamed to trash/<id>/payload/
 *   - Symbolic link: only record target in meta, restore by recreating symlink
 *   - meta: trash/<id>/.trash-meta.json
 *   - Expiry policy: 7 days TTL, lazy cleanup (list endpoint and startup trigger purge)
 */
import fs from 'fs/promises'
import path from 'path'
import os from 'os'
import crypto from 'crypto'
import type { Source } from '../types.js'

function trashRoot(): string {
  const home = process.env.HOME || process.env.USERPROFILE || os.homedir()
  return path.join(home, '.openclaw', 'skill-hub-trash')
}
export const TRASH_TTL_MS = 7 * 24 * 60 * 60 * 1000

export interface TrashMeta {
  id: string
  skillName: string
  originalPath: string
  source: Source
  isSymlink: boolean
  symlinkTarget?: string
  deletedAt: string
  expiresAt: string
  sizeBytes?: number
}

export interface TrashEntry extends TrashMeta {
  daysRemaining: number
}

function newId(): string {
  const now = Date.now().toString(36)
  const rand = crypto.randomBytes(4).toString('hex')
  return `${now}-${rand}`
}

async function ensureRoot(): Promise<void> {
  await fs.mkdir(trashRoot(), { recursive: true })
}

function entryDir(id: string): string {
  return path.join(trashRoot(), id)
}

function metaPath(id: string): string {
  return path.join(entryDir(id), '.trash-meta.json')
}

function payloadPath(id: string): string {
  return path.join(entryDir(id), 'payload')
}

const RETRYABLE_RENAME_CODES = new Set(['EPERM', 'EBUSY', 'EACCES', 'ENOTEMPTY'])

async function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

function windowsHint(): string {
  if (process.platform !== 'win32') return ''
  return (
    '\n\nTip: On Windows, this is usually caused by files being locked by other processes:\n' +
    '  1. OpenClaw agent still running — fully exit via Task Manager\n' +
    '  2. VS Code has this skill file open\n' +
    '  3. OneDrive/Cloud sync is syncing — pause sync and retry\n' +
    '  4. Antivirus scanning the directory\n' +
    '  5. Windows Search holding file handles\n' +
    'Close related software and try again; if it still fails, manually delete in Explorer.'
  )
}

async function renameWithFallback(src: string, dest: string): Promise<void> {
  const delays = [0, 80, 200, 450]
  let lastErr: any = null

  for (let i = 0; i < delays.length; i++) {
    if (delays[i] > 0) await sleep(delays[i])
    try {
      await fs.rename(src, dest)
      return
    } catch (err: any) {
      lastErr = err
      if (err?.code === 'EXDEV') break
      if (!RETRYABLE_RENAME_CODES.has(err?.code)) throw err
    }
  }

  try {
    await copyDir(src, dest)
  } catch (err: any) {
    const base = lastErr?.message || err?.message || 'copy failed'
    throw new Error(`${base}${windowsHint()}`)
  }

  try {
    await fs.rm(src, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  } catch (err: any) {
    throw new Error(
      `File copied to trash, but original cleanup failed: ${err?.message || err}\n` +
        `Source: ${src}\n` +
        `Please manually delete this directory in Explorer. ${windowsHint()}`,
    )
  }
}

async function readMeta(id: string): Promise<TrashMeta | null> {
  try {
    const raw = await fs.readFile(metaPath(id), 'utf-8')
    return JSON.parse(raw) as TrashMeta
  } catch {
    return null
  }
}

async function writeMeta(meta: TrashMeta): Promise<void> {
  await fs.writeFile(metaPath(meta.id), JSON.stringify(meta, null, 2), 'utf-8')
}

async function dirSize(dir: string): Promise<number> {
  let total = 0
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true })
    for (const e of entries) {
      const full = path.join(dir, e.name)
      if (e.isDirectory()) {
        total += await dirSize(full)
      } else if (e.isFile()) {
        try {
          const st = await fs.stat(full)
          total += st.size
        } catch {}
      }
    }
  } catch {}
  return total
}

function inferSource(skillPath: string): Source {
  const home = os.homedir()
  const builtinDir = path.join(home, '.local', 'lib', 'node_modules', 'openclaw', 'skills')
  const workspaceDir = path.join(home, '.openclaw', 'workspace', 'skills')
  const extensionsDir = path.join(home, '.openclaw', 'extensions')

  const builtinRelative = path.relative(builtinDir, skillPath)
  if (!builtinRelative.startsWith('..') && !path.isAbsolute(builtinRelative)) {
    return 'builtin'
  }

  const workspaceRelative = path.relative(workspaceDir, skillPath)
  if (!workspaceRelative.startsWith('..') && !path.isAbsolute(workspaceRelative)) {
    return 'workspace'
  }

  const extRelative = path.relative(extensionsDir, skillPath)
  if (!extRelative.startsWith('..') && !path.isAbsolute(extRelative)) {
    return 'extension'
  }

  return 'workspace' // Default fallback
}

/**
 * Move a skill to trash. Returns trash entry metadata.
 */
export async function moveToTrash(skillPath: string, skillName?: string): Promise<TrashMeta> {
  await ensureRoot()

  const stat = await fs.lstat(skillPath)
  const id = newId()
  const dir = entryDir(id)
  await fs.mkdir(dir, { recursive: true })

  const now = new Date()
  const expires = new Date(now.getTime() + TRASH_TTL_MS)
  const source = inferSource(skillPath)
  const name = skillName || path.basename(skillPath)

  if (stat.isSymbolicLink()) {
    const target = await fs.readlink(skillPath)
    const meta: TrashMeta = {
      id,
      skillName: name,
      originalPath: skillPath,
      source,
      isSymlink: true,
      symlinkTarget: target,
      deletedAt: now.toISOString(),
      expiresAt: expires.toISOString(),
    }
    await writeMeta(meta)
    await fs.unlink(skillPath)
    return meta
  }

  const dest = payloadPath(id)
  await renameWithFallback(skillPath, dest)

  const size = await dirSize(dest).catch(() => 0)
  const meta: TrashMeta = {
    id,
    skillName: name,
    originalPath: skillPath,
    source,
    isSymlink: false,
    deletedAt: now.toISOString(),
    expiresAt: expires.toISOString(),
    sizeBytes: size,
  }
  await writeMeta(meta)
  return meta
}

/**
 * List trash entries (also triggers expired cleanup)
 */
export async function listTrash(): Promise<TrashEntry[]> {
  await ensureRoot()
  await purgeExpired()

  const entries: TrashEntry[] = []
  let dirs: string[] = []
  try {
    dirs = await fs.readdir(trashRoot())
  } catch {
    return entries
  }

  const nowMs = Date.now()
  for (const id of dirs) {
    const meta = await readMeta(id)
    if (!meta) continue
    const expiresMs = new Date(meta.expiresAt).getTime()
    const daysRemaining = Math.max(0, Math.ceil((expiresMs - nowMs) / (24 * 60 * 60 * 1000)))
    entries.push({ ...meta, daysRemaining })
  }

  entries.sort((a, b) => new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime())
  return entries
}

/**
 * Restore an entry to its original location.
 * - If target exists and force=false → throw TrashConflictError
 * - If force=true → move target to new trash entry (backup), then restore
 */
export class TrashConflictError extends Error {
  constructor(public targetPath: string) {
    super(`Target already exists: ${targetPath}`)
    this.name = 'TrashConflictError'
  }
}

export class TrashNotFoundError extends Error {
  constructor(id: string) {
    super(`Trash entry not found: ${id}`)
    this.name = 'TrashNotFoundError'
  }
}

export async function restoreFromTrash(id: string, force = false): Promise<TrashMeta> {
  const meta = await readMeta(id)
  if (!meta) throw new TrashNotFoundError(id)

  let targetExists = false
  try {
    await fs.lstat(meta.originalPath)
    targetExists = true
  } catch {}

  if (targetExists) {
    if (!force) throw new TrashConflictError(meta.originalPath)
    await moveToTrash(meta.originalPath, meta.skillName)
  }

  await fs.mkdir(path.dirname(meta.originalPath), { recursive: true })

  if (meta.isSymlink && meta.symlinkTarget) {
    await fs.symlink(meta.symlinkTarget, meta.originalPath)
  } else {
    const src = payloadPath(id)
    await renameWithFallback(src, meta.originalPath)
  }

  await fs.rm(entryDir(id), { recursive: true, force: true })
  return meta
}

/**
 * Permanently delete an entry
 */
export async function purgeOne(id: string): Promise<boolean> {
  const dir = entryDir(id)
  try {
    await fs.rm(dir, { recursive: true, force: true })
    return true
  } catch {
    return false
  }
}

/**
 * Scan and delete all expired entries
 */
export async function purgeExpired(): Promise<number> {
  await ensureRoot()
  let dirs: string[] = []
  try {
    dirs = await fs.readdir(trashRoot())
  } catch {
    return 0
  }
  const now = Date.now()
  let removed = 0
  for (const id of dirs) {
    const meta = await readMeta(id)
    if (!meta) {
      await fs.rm(entryDir(id), { recursive: true, force: true }).catch(() => {})
      continue
    }
    if (new Date(meta.expiresAt).getTime() <= now) {
      await fs.rm(entryDir(id), { recursive: true, force: true }).catch(() => {})
      removed++
    }
  }
  return removed
}

async function copyDir(src: string, dest: string): Promise<void> {
  await fs.mkdir(dest, { recursive: true })
  const entries = await fs.readdir(src, { withFileTypes: true })
  for (const entry of entries) {
    const s = path.join(src, entry.name)
    const d = path.join(dest, entry.name)
    if (entry.isSymbolicLink()) {
      const target = await fs.readlink(s)
      await fs.symlink(target, d)
    } else if (entry.isDirectory()) {
      await copyDir(s, d)
    } else if (entry.isFile()) {
      await fs.copyFile(s, d)
    }
  }
}
