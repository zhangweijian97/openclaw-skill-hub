import { useEffect, useState, useCallback } from 'react'
import { useSkills } from './hooks/useSkills'
import { useTheme } from './hooks/useTheme'
import { StatsBar } from './components/StatsBar'
import { Sidebar } from './components/Sidebar'
import { SkillGrid } from './components/SkillGrid'
import { SkillDetail } from './components/SkillDetail'
import { Dashboard } from './components/Dashboard'
import { TrashView } from './components/TrashView'
import { ConflictsView } from './components/ConflictsView'
import { AboutModal } from './components/AboutModal'
import { Footer } from './components/Footer'
import type { Skill } from './hooks/useSkills'

type GroupBy = 'none' | 'source'
type View = 'skills' | 'dashboard' | 'trash' | 'conflicts'

function App() {
  const { allSkills, skills, stats, conflicts, loading, error, scan, filterSkills } = useSkills()
  const { theme, toggle: toggleTheme } = useTheme()

  const [view, setView] = useState<View>('skills')
  const [sourceFilter, setSourceFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [groupBy, setGroupBy] = useState<GroupBy>('source')
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null)
  const [lastUpdate, setLastUpdate] = useState<string | null>(null)
  const [trashCount, setTrashCount] = useState(0)
  const [selectMode, setSelectMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false)
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    try { return localStorage.getItem('ochub:sidebar') !== 'closed' } catch { return true }
  })

  useEffect(() => {
    try { localStorage.setItem('ochub:sidebar', sidebarOpen ? 'open' : 'closed') } catch {}
  }, [sidebarOpen])

  useEffect(() => { scan() }, [scan])

  const applyFilters = useCallback((overrides?: { source?: string; search?: string }) => {
    filterSkills({
      source: overrides?.source ?? sourceFilter,
      search: overrides?.search ?? search,
    })
  }, [filterSkills, sourceFilter, search])

  const handleSourceChange = (v: string) => { setSourceFilter(v); applyFilters({ source: v }) }
  const handleSearch = (q: string) => { setSearch(q); applyFilters({ search: q }) }

  // Select mode
  const toggleSelectMode = () => { setSelectMode(prev => { if (prev) setSelectedIds(new Set()); return !prev }) }
  const handleSelectToggle = useCallback((skill: Skill) => {
    setSelectedIds(prev => { const next = new Set(prev); if (next.has(skill.id)) next.delete(skill.id); else next.add(skill.id); return next })
  }, [])

  const performBulkDelete = async () => {
    setBulkDeleting(true)
    try {
      const items = Array.from(selectedIds).map(id => allSkills.find(s => s.id === id)).filter((s): s is Skill => !!s).map(s => ({ id: s.id, path: s.path, skillName: s.name }))
      const res = await fetch('/api/skills/batch/delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items }) })
      const data = await res.json()
      setSelectedIds(new Set()); setSelectMode(false); setBulkDeleteConfirm(false)
      await scan(); setTrashCount(prev => prev + (data.okCount ?? 0))
    } catch {} finally { setBulkDeleting(false) }
  }

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') { setSelectedSkill(null); setBulkDeleteConfirm(false) } }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-[1400px] mx-auto px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => setAboutOpen(true)} className="flex items-center gap-3 group">
              <div className="w-9 h-9 rounded-xl bg-orange-400 flex items-center justify-center text-slate-900 font-bold text-base shadow-lg shadow-orange-400/20 group-hover:scale-105 transition-all">🦞</div>
              <div className="text-left">
                <h1 className="text-base font-bold text-slate-100 leading-tight group-hover:text-orange-300 transition-colors">OpenClaw Skill Hub</h1>
                {lastUpdate && <p className="text-[11px] text-green-500/60">最近更新 {lastUpdate}</p>}
              </div>
            </button>

            <div className="flex items-center gap-0.5 bg-slate-900 rounded-lg border border-slate-800 p-0.5 ml-4">
              {([
                { value: 'skills', label: 'Skills' },
                { value: 'dashboard', label: '仪表盘' },
                { value: 'trash', label: '回收站' },
              ] as { value: View; label: string }[]).map(opt => (
                <button key={opt.value} onClick={() => setView(opt.value)}
                  className={`px-3 py-1 rounded-md text-xs transition-all flex items-center gap-1.5 ${view === opt.value ? 'bg-slate-700 text-slate-200 shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}>
                  <span>{opt.label}</span>
                  {opt.value === 'trash' && trashCount > 0 && (
                    <span className="inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-semibold">{trashCount}</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {view === 'skills' && (
              <div className="relative hidden md:block">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
                </svg>
                <input type="text" placeholder="搜索 Skills..." value={search} onChange={e => handleSearch(e.target.value)}
                  className="w-72 pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20 transition-all" />
              </div>
            )}

            <button onClick={toggleTheme} className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-all" title={theme === 'dark' ? '日间模式' : '夜间模式'}>
              {theme === 'dark' ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5" /><path d="M12 1v2m0 18v2M4.22 4.22l1.42 1.42m12.72 12.72 1.42 1.42M1 12h2m18 0h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" /></svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>
              )}
            </button>

            <button onClick={scan} disabled={loading}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 disabled:opacity-50 rounded-lg text-sm font-medium text-white transition-all shadow-lg shadow-indigo-600/20 flex items-center gap-2">
              {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg>
              )}
              <span>{loading ? '扫描中...' : '一键扫描'}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-[1400px] mx-auto px-6 py-6">
        {stats.total > 0 && <StatsBar stats={stats} conflicts={conflicts.length} />}

        {error && (
          <div className="mb-4 p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            <div className="font-semibold mb-1">扫描失败：{error}</div>
            <button onClick={scan} className="mt-2 px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 rounded text-red-200 text-xs">重试</button>
          </div>
        )}

        {view === 'dashboard' ? (
          <Dashboard stats={stats} skills={allSkills} />
        ) : view === 'trash' ? (
          <TrashView onCountChange={setTrashCount} onRestored={scan} />
        ) : view === 'conflicts' ? (
          <ConflictsView conflicts={conflicts} onSkillClick={setSelectedSkill} />
        ) : (
          <>
            {/* Mobile search */}
            <div className="md:hidden mb-4">
              <input type="text" placeholder="搜索 Skills..." value={search} onChange={e => handleSearch(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none" />
            </div>

            <div className="flex flex-col lg:flex-row gap-6">
              {sidebarOpen && <Sidebar stats={stats} sourceFilter={sourceFilter} onSourceChange={handleSourceChange} />}

              <main className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <button onClick={() => setSidebarOpen(v => !v)} className="p-1.5 rounded-md border border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-all">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        {sidebarOpen ? <><rect x="3" y="3" width="18" height="18" rx="2" /><line x1="9" y1="3" x2="9" y2="21" /></> : <><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" /></>}
                      </svg>
                    </button>
                    <span className="text-sm text-slate-500">共 <span className="text-slate-300 font-medium">{skills.length}</span> 个 Skill</span>
                    {conflicts.length > 0 && (
                      <button onClick={() => setView('conflicts')} className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border bg-amber-500/10 border-amber-500/30 text-amber-300 hover:bg-amber-500/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                        <span>{conflicts.length} 组冲突 →</span>
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={toggleSelectMode} className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-all ${selectMode ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-300' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'}`}>
                      <span>{selectMode ? '完成' : '批量选择'}</span>
                    </button>
                    <div className="flex items-center gap-1 bg-slate-900 rounded-lg border border-slate-800 p-0.5">
                      {([{ value: 'source', label: '按来源' }, { value: 'none', label: '平铺' }] as { value: GroupBy; label: string }[]).map(opt => (
                        <button key={opt.value} onClick={() => setGroupBy(opt.value)} className={`px-3 py-1 rounded-md text-xs transition-all ${groupBy === opt.value ? 'bg-slate-700 text-slate-200 shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}>
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {selectMode && (
                  <div className="mb-4 p-3 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-between">
                    <div className="flex items-center gap-3 text-sm">
                      <span className="text-indigo-300 font-medium">已选 {selectedIds.size} / {skills.length} 个</span>
                      {selectedIds.size > 0 && <button onClick={() => setSelectedIds(new Set())} className="text-xs text-slate-400 hover:text-slate-200">取消</button>}
                    </div>
                    <button onClick={() => setBulkDeleteConfirm(true)} disabled={selectedIds.size === 0}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/15 hover:bg-red-500/25 disabled:opacity-40 border border-red-500/30 rounded-md text-xs font-medium text-red-300">
                      删除所选 ({selectedIds.size})
                    </button>
                  </div>
                )}

                {loading && skills.length === 0 ? (
                  <div className="flex items-center justify-center h-64">
                    <div className="text-slate-400 flex flex-col items-center gap-3">
                      <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                      <span className="text-sm">正在扫描 Skills...</span>
                    </div>
                  </div>
                ) : skills.length === 0 && stats.total === 0 ? (
                  <div className="flex items-center justify-center h-64">
                    <div className="text-center">
                      <div className="text-4xl mb-3">🔍</div>
                      <p className="text-slate-300 mb-1">暂无 Skills</p>
                      <p className="text-sm text-slate-500">点击「一键扫描」发现你的 OpenClaw Skills</p>
                    </div>
                  </div>
                ) : (
                  <SkillGrid skills={skills} groupBy={groupBy} onSkillClick={setSelectedSkill} selectMode={selectMode} selectedIds={selectedIds} onSelectToggle={handleSelectToggle} />
                )}
              </main>
            </div>
          </>
        )}

        <Footer onAboutClick={() => setAboutOpen(true)} />
      </div>

      {/* About modal */}
      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} stats={stats} conflictCount={conflicts.length} />

      {/* Bulk delete confirm */}
      {bulkDeleteConfirm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-100">批量删除确认</h3>
            <p className="text-sm text-slate-400">即将把 <span className="text-slate-200 font-semibold">{selectedIds.size}</span> 个 Skill 移到回收站。7 天内可恢复。</p>
            <div className="flex items-center gap-3 pt-1">
              <button onClick={performBulkDelete} disabled={bulkDeleting} className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 disabled:opacity-40 rounded-lg text-sm font-medium text-red-300">{bulkDeleting ? '删除中...' : `确认删除 ${selectedIds.size} 个`}</button>
              <button onClick={() => setBulkDeleteConfirm(false)} disabled={bulkDeleting} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm text-slate-300">取消</button>
            </div>
          </div>
        </div>
      )}

      {/* Detail modal */}
      {selectedSkill && (
        <SkillDetail skill={selectedSkill} onClose={() => setSelectedSkill(null)}
          onSaveContent={async (skill, content) => {
            await fetch(`/api/skills/${skill.id}/content`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ realPath: skill.path, content }) })
            await scan(); setLastUpdate(new Date().toLocaleTimeString('zh-CN'))
          }}
          onDelete={async (skill) => {
            const res = await fetch(`/api/skills/${skill.id}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path: skill.path, skillName: skill.name }) })
            const data = await res.json()
            if (!data.ok) throw new Error(data.error)
            setSelectedSkill(null); await scan(); setTrashCount(prev => prev + 1)
          }}
        />
      )}
    </div>
  )
}

export default App
