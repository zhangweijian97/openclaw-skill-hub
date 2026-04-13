import type { ConflictGroup, Skill } from '../hooks/useSkills'

interface ConflictsViewProps {
  conflicts: ConflictGroup[]
  onSkillClick?: (skill: Skill) => void
  onDelete?: (skill: Skill) => Promise<void>
}

export function ConflictsView({ conflicts, onSkillClick, onDelete }: ConflictsViewProps) {
  if (conflicts.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-3xl mb-2">✅</div>
        <p className="text-slate-400">没有同名冲突</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-slate-200">同名冲突</h2>
      <p className="text-sm text-slate-500">以下 Skills 存在同名冲突，请检查并删除不需要的版本。</p>
      <div className="space-y-3">
        {conflicts.map(group => (
          <div key={group.name} className="rounded-xl border border-amber-500/30 bg-slate-800/40 p-4">
            <h3 className="text-sm font-semibold text-amber-300 mb-3">/{group.name} ({group.skills.length} 个)</h3>
            <div className="space-y-2">
              {group.skills.map(s => (
                <div key={s.id} className="flex items-center justify-between py-1 px-2 rounded bg-slate-800/60">
                  <button onClick={() => onSkillClick?.(s)} className="text-xs text-slate-300 hover:text-indigo-400 truncate flex-1 text-left">
                    {s.path}
                  </button>
                  <span className="text-xs text-slate-500 mx-2">{s.source}</span>
                  {onDelete && (
                    <button onClick={() => onDelete(s)} className="text-xs text-red-400 hover:text-red-300">删除</button>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
