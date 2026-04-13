import type { Stats } from '../hooks/useSkills'

interface StatsBarProps {
  stats: Stats
  conflicts?: number
}

export function StatsBar({ stats, conflicts = 0 }: StatsBarProps) {
  const items = [
    { label: '总数', value: stats.total, color: 'text-indigo-400', bg: 'from-indigo-950/40 to-slate-800/50' },
    { label: '内置', value: stats.builtin, color: 'text-blue-400', bg: 'from-blue-950/40 to-slate-800/50' },
    { label: '插件', value: stats.extension, color: 'text-purple-400', bg: 'from-purple-950/40 to-slate-800/50' },
    { label: '工作区', value: stats.workspace, color: 'text-green-400', bg: 'from-green-950/40 to-slate-800/50' },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
      {items.map((item) => (
        <div key={item.label} className={`rounded-xl border border-slate-700/50 bg-gradient-to-br ${item.bg} p-4`}>
          <div className={`text-2xl font-bold ${item.color}`}>{item.value}</div>
          <div className="text-xs text-slate-500 mt-1">{item.label}</div>
        </div>
      ))}
      {conflicts > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-gradient-to-br from-amber-950/40 to-slate-800/50 p-4">
          <div className="text-2xl font-bold text-amber-400">{conflicts}</div>
          <div className="text-xs text-slate-500 mt-1">冲突</div>
        </div>
      )}
    </div>
  )
}
