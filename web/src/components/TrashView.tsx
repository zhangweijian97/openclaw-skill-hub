import { useState, useEffect, useCallback } from 'react'

interface TrashItem {
  id: string
  name: string
  originalPath: string
  deletedAt: string
  expiresAt: string
}

export function TrashView({ onCountChange, onRestored }: { onCountChange?: (count: number) => void; onRestored?: () => void }) {
  const [items, setItems] = useState<TrashItem[]>([])
  const [loading, setLoading] = useState(true)

  const fetchTrash = useCallback(async () => {
    try {
      const res = await fetch('/api/trash')
      const data = await res.json()
      setItems(data.items || [])
      onCountChange?.((data.items || []).length)
    } catch {} finally {
      setLoading(false)
    }
  }, [onCountChange])

  useEffect(() => { fetchTrash() }, [fetchTrash])

  const handleRestore = async (id: string) => {
    await fetch(`/api/trash/${id}/restore`, { method: 'POST' })
    await fetchTrash()
    onRestored?.()
  }

  const handlePermanentDelete = async (id: string) => {
    if (!confirm('永久删除后无法恢复，确定？')) return
    await fetch(`/api/trash/${id}`, { method: 'DELETE' })
    await fetchTrash()
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-slate-200">回收站</h2>

      {loading ? (
        <div className="text-center py-12 text-slate-500">加载中...</div>
      ) : items.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-3xl mb-2">🗑️</div>
          <p className="text-slate-400">回收站为空</p>
          <p className="text-xs text-slate-600 mt-1">删除的 Skills 会保留 7 天</p>
        </div>
      ) : (
        <div className="space-y-2">
          {items.map(item => (
            <div key={item.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-800/40 border border-slate-700/50">
              <div>
                <div className="text-sm text-slate-200">/{item.name}</div>
                <div className="text-xs text-slate-500">{item.originalPath}</div>
                <div className="text-xs text-slate-600">删除于 {new Date(item.deletedAt).toLocaleString('zh-CN')} · 过期 {new Date(item.expiresAt).toLocaleDateString('zh-CN')}</div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => handleRestore(item.id)} className="px-3 py-1 text-xs text-indigo-400 hover:bg-indigo-500/10 rounded-lg">恢复</button>
                <button onClick={() => handlePermanentDelete(item.id)} className="px-3 py-1 text-xs text-red-400 hover:bg-red-500/10 rounded-lg">永久删除</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
