import { SOURCE_ORDER, getSourceMeta } from '../sources'
import type { Stats } from '../hooks/useSkills'

interface SidebarProps {
  stats: Stats
  sourceFilter: string
  onSourceChange: (v: string) => void
}

export function Sidebar({ stats, sourceFilter, onSourceChange }: SidebarProps) {
  const totalBySource: Record<string, number> = {
    builtin: stats.builtin,
    extension: stats.extension,
    workspace: stats.workspace,
  }

  return (
    <aside className="w-56 shrink-0 space-y-6">
      <div>
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
          来源
        </h3>
        <div className="space-y-1">
          <button
            onClick={() => onSourceChange('all')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-all ${
              sourceFilter === 'all'
                ? 'bg-indigo-500/15 text-indigo-300'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <span>全部</span>
            <span className={`text-xs ${sourceFilter === 'all' ? 'text-indigo-400' : 'text-slate-600'}`}>
              {stats.total}
            </span>
          </button>

          {SOURCE_ORDER.filter(id => id !== 'unknown').map(id => {
            const meta = getSourceMeta(id)
            const count = totalBySource[id] || 0
            if (count === 0) return null
            return (
              <button
                key={id}
                onClick={() => onSourceChange(id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-all ${
                  sourceFilter === id
                    ? 'bg-indigo-500/15 text-indigo-300'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span>{meta.icon}</span>
                  <span>{meta.name}</span>
                </span>
                <span className={`text-xs ${sourceFilter === id ? 'text-indigo-400' : 'text-slate-600'}`}>
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </aside>
  )
}
