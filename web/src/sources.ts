export type SourceId = 'builtin' | 'extension' | 'workspace' | 'unknown'

export interface SourceMeta {
  id: SourceId
  name: string
  icon: string
  color: { bg: string; text: string; ring: string }
}

const c = {
  blue:    { bg: 'bg-blue-500/15',    text: 'text-blue-300',    ring: 'ring-blue-500/30' },
  purple:  { bg: 'bg-purple-500/15',  text: 'text-purple-300',  ring: 'ring-purple-500/30' },
  green:   { bg: 'bg-green-500/15',   text: 'text-green-300',   ring: 'ring-green-500/30' },
  gray:    { bg: 'bg-gray-500/15',    text: 'text-gray-400',    ring: 'ring-gray-500/30' },
}

export const SOURCE_META: Record<SourceId, SourceMeta> = {
  builtin:   { id: 'builtin',   name: 'Built-in',   icon: '🔧', color: c.blue },
  extension: { id: 'extension', name: 'Extensions',  icon: '🔌', color: c.purple },
  workspace: { id: 'workspace', name: 'Workspace',   icon: '📁', color: c.green },
  unknown:   { id: 'unknown',   name: 'Unknown',     icon: '❔', color: c.gray },
}

export const SOURCE_ORDER: SourceId[] = ['builtin', 'extension', 'workspace', 'unknown']

export function getSourceMeta(id: string): SourceMeta {
  return SOURCE_META[id as SourceId] || SOURCE_META.unknown
}
