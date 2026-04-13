import type { Skill } from '../hooks/useSkills'

interface SkillGridProps {
  skills: Skill[]
  groupBy: 'none' | 'source'
  onSkillClick: (skill: Skill) => void
  selectMode?: boolean
  selectedIds?: Set<string>
  onSelectToggle?: (skill: Skill) => void
}

const SOURCE_LABELS: Record<string, { icon: string; label: string }> = {
  builtin: { icon: '🔧', label: 'Built-in Skills' },
  extension: { icon: '🔌', label: 'Extension Skills' },
  workspace: { icon: '📁', label: 'Workspace Skills' },
}

export function SkillGrid({ skills, groupBy, onSkillClick, selectMode, selectedIds, onSelectToggle }: SkillGridProps) {
  if (groupBy === 'none') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {skills.map((skill) => (
          <SkillCard key={skill.id} skill={skill} />
        ))}
      </div>
    )
  }

  // Group by source
  const groups: Record<string, Skill[]> = {}
  for (const skill of skills) {
    const key = skill.source
    if (!groups[key]) groups[key] = []
    groups[key].push(skill)
  }

  const sourceOrder = ['builtin', 'extension', 'workspace']

  return (
    <div className="space-y-6">
      {sourceOrder.map((source) => {
        const group = groups[source]
        if (!group || group.length === 0) return null
        const meta = SOURCE_LABELS[source] || { icon: '❓', label: source }
        return (
          <div key={source}>
            <div className="flex items-center gap-2 mb-3">
              <span>{meta.icon}</span>
              <h3 className="text-sm font-semibold text-slate-300">{meta.label}</h3>
              <span className="text-xs text-slate-500">({group.length})</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {group.map((skill) => (
                <SkillCard key={skill.id} skill={skill} />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )

  function SkillCard({ skill }: { skill: Skill }) {
    const isSelected = selectedIds?.has(skill.id)
    return (
      <div onClick={() => selectMode ? onSelectToggle?.(skill) : onSkillClick(skill)} className="contents">
        <div className="group relative rounded-xl border p-4 cursor-pointer transition-all duration-200
          border-slate-700/50 bg-slate-800/40 hover:border-indigo-500/50 hover:bg-slate-800/80">
          <div className="flex items-start justify-between mb-2 gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              {selectMode && (
                <div className={`w-4 h-4 shrink-0 rounded border-2 flex items-center justify-center transition-all ${
                  isSelected ? 'bg-indigo-600 border-indigo-600' : 'bg-slate-900/80 border-slate-600'
                }`}>
                  {isSelected && (
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" className="text-white">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </div>
              )}
              <h3 className="text-sm font-semibold text-slate-100 group-hover:text-indigo-400 transition-colors truncate">
                /{skill.name}
              </h3>
            </div>
            {skill.hasConflict && (
              <div className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
            )}
          </div>
          <p className="text-xs text-slate-400 line-clamp-2 mb-3 leading-relaxed min-h-[2.5rem]">
            {skill.description || '无描述'}
          </p>
          <div className="flex items-center justify-between">
            <SourceBadge source={skill.source} />
            <span className="text-xs text-slate-500">{skill.files.length} 文件</span>
          </div>
        </div>
      </div>
    )
  }

  function SourceBadge({ source }: { source: string }) {
    const colors: Record<string, string> = {
      builtin: 'bg-blue-500/15 text-blue-300',
      extension: 'bg-purple-500/15 text-purple-300',
      workspace: 'bg-green-500/15 text-green-300',
    }
    const icons: Record<string, string> = { builtin: '🔧', extension: '🔌', workspace: '📁' }
    const names: Record<string, string> = { builtin: '内置', extension: '插件', workspace: '工作区' }
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium ${colors[source] || 'bg-gray-500/15 text-gray-400'}`}>
        <span>{icons[source] || '❔'}</span>
        <span>{names[source] || source}</span>
      </span>
    )
  }
}
