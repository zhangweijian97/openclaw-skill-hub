import fs from 'fs/promises'
import path from 'path'
import type { Source } from '../types.js'

export interface SymlinkInfo {
  isSymlink: boolean
  realPath: string
  target?: string
}

export async function resolveSymlink(skillPath: string): Promise<SymlinkInfo> {
  try {
    const stat = await fs.lstat(skillPath)
    if (stat.isSymbolicLink()) {
      const target = await fs.readlink(skillPath)
      const realPath = path.resolve(path.dirname(skillPath), target)
      return { isSymlink: true, realPath, target }
    }
    return { isSymlink: false, realPath: skillPath }
  } catch {
    return { isSymlink: false, realPath: skillPath }
  }
}

export function identifySource(
  skillRealPath: string,
  homedir: string,
  fallbackSource: Source,
): Source {
  const builtinDir = path.join(homedir, '.local', 'lib', 'node_modules', 'openclaw', 'skills')
  const workspaceDir = path.join(homedir, '.openclaw', 'workspace', 'skills')

  const relative = path.relative(builtinDir, skillRealPath)
  if (!relative.startsWith('..') && !path.isAbsolute(relative)) {
    return 'builtin'
  }

  const workspaceRelative = path.relative(workspaceDir, skillRealPath)
  if (!workspaceRelative.startsWith('..') && !path.isAbsolute(workspaceRelative)) {
    return 'workspace'
  }

  // Check if it's under ~/.openclaw/extensions/
  const extensionsDir = path.join(homedir, '.openclaw', 'extensions')
  const extRelative = path.relative(extensionsDir, skillRealPath)
  if (!extRelative.startsWith('..') && !path.isAbsolute(extRelative)) {
    return 'extension'
  }

  return fallbackSource
}
