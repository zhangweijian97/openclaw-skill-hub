import type { Stats, Skill } from '../hooks/useSkills'

interface DashboardProps {
  stats: Stats
  skills: Skill[]
}

export function Dashboard({ stats, skills }: DashboardProps) {
  const sourceCounts: Record<string, number> = { builtin: 0, extension: 0, workspace: 0 }
  skills.forEach(s => { sourceCounts[s.source] = (sourceCounts[s.source] || 0) + 1 })

  const topByFiles = [...skills].sort((a, b) => b.files.length - a.files.length).slice(0, 10)

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold text-slate-200">仪表盘</h2>

      {/* Source distribution */}
      <div className="rounded-xl border border-slate-700/50 bg-slate-800/40 p-5">
        <h3 className="text-sm font-medium text-slate-300 mb-4">来源分布</h3>
        <div className="space-y-3">
          {[
            { label: '内置', count: stats.builtin, total: stats.total, color: 'bg-blue-500', source: 'builtin' },
            { label: '插件', count: stats.extension, total: stats.total, color: 'bg-purple-500', source: 'extension' },
            { label: '工作区', count: stats.workspace, total: stats.total, color: 'bg-green-500', source: 'workspace' },
          ].map(item => (
            <div key={item.source}>
              <div className="flex justify-between text-xs text-slate-400 mb-1">
                <span>{item.label}</span>
                <span>{item.count} ({item.total > 0 ? Math.round(item.count / item.total * 100) : 0}%)</span>
              </div>
              <div className="h-2 bg-slate-700/50 rounded-full overflow-hidden">
                <div className={`h-full ${item.color} rounded-full transition-all`} style={{ width: `${item.total > 0 ? (item.count / item.total * 100) : 0}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Top skills by file count */}
      <div className="rounded-xl border border-slate-700/50 bg-slate-800/40 p-5">
        <h3 className="text-sm font-medium text-slate-300 mb-4">文件最多的 Skills</h3>
        <div className="space-y-2">
          {topByFiles.map((s, i) => (
            <div key={s.id} className="flex items-center gap-3 py-1">
              <span className="text-xs text-slate-500 w-5">{i + 1}.</span>
              <span className="text-sm text-slate-200 truncate flex-1">/{s.name}</span>
              <span className="text-xs text-slate-500">{s.files.length} 文件</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
