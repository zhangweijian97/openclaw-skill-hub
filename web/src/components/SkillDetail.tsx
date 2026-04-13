import { useState } from 'react'
import { SourceBadge } from './SourceBadge'
import type { Skill } from '../hooks/useSkills'

interface SkillDetailProps {
  skill: Skill
  onClose: () => void
  onSaveContent: (skill: Skill, content: string) => Promise<void>
  onDelete: (skill: Skill) => Promise<void>
}

function InfoRow({ label, value }: { label: string; value?: string }) {
  if (!value) return null
  return (
    <div className="flex items-start gap-2 py-1">
      <span className="text-xs text-slate-500 shrink-0 w-16">{label}</span>
      <span className="text-xs text-slate-300 break-all">{value}</span>
    </div>
  )
}

export function SkillDetail({ skill, onClose, onSaveContent, onDelete }: SkillDetailProps) {
  const [editing, setEditing] = useState(false)
  const [content, setContent] = useState(skill.content)
  const [saving, setSaving] = useState(false)
  const [versions, setVersions] = useState<any[]>([])
  const [showVersions, setShowVersions] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    try {
      await onSaveContent(skill, content)
      setEditing(false)
    } catch (e: any) {
      alert('保存失败: ' + (e.message || e))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm(`确定要删除 "${skill.name}" 吗？删除后可在回收站恢复。`)) return
    try {
      await onDelete(skill)
      onClose()
    } catch (e: any) {
      alert('删除失败: ' + (e.message || e))
    }
  }

  const loadVersions = async () => {
    try {
      const res = await fetch(`/api/skills/${skill.id}/versions`)
      const data = await res.json()
      setVersions(data.versions || [])
      setShowVersions(true)
    } catch {}
  }

  const restoreVersion = async (vid: string) => {
    if (!confirm('确定要恢复到这个版本吗？')) return
    try {
      await fetch(`/api/skills/${skill.id}/versions/${vid}/restore`, { method: 'POST' })
      const res = await fetch(`/api/skills/${skill.id}`)
      const data = await res.json()
      setContent(data.content)
      setShowVersions(false)
    } catch {}
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
              /{skill.name}
            </h2>
            <div className="flex items-center gap-2 mt-1">
              <SourceBadge source={skill.source} />
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800 transition-all">
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-5 space-y-4">
          {/* Meta */}
          <div className="rounded-lg bg-slate-800/50 border border-slate-700/50 p-3 space-y-1">
            <InfoRow label="路径" value={skill.path} />
            <InfoRow label="文件" value={`${skill.files.length} 个`} />
            <InfoRow label="修改" value={new Date(skill.lastModified).toLocaleString('zh-CN')} />
            {skill.frontmatter?.description && (
              <InfoRow label="描述" value={String(skill.frontmatter.description)} />
            )}
          </div>

          {/* Editor */}
          {editing ? (
            <div>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full min-h-[400px] bg-slate-800 border border-slate-700 rounded-lg p-4 font-mono text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 resize-none"
                spellCheck={false}
              />
              <div className="flex gap-2 mt-3">
                <button onClick={handleSave} disabled={saving} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm text-white disabled:opacity-50">
                  {saving ? '保存中...' : '保存'}
                </button>
                <button onClick={() => { setEditing(false); setContent(skill.content) }} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm text-slate-300">
                  取消
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium text-slate-400">SKILL.md</h3>
                <div className="flex gap-2">
                  <button onClick={loadVersions} className="text-xs text-slate-500 hover:text-slate-300 transition-colors">
                    版本历史
                  </button>
                  <button onClick={() => setEditing(true)} className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
                    编辑
                  </button>
                </div>
              </div>
              <pre className="rounded-lg bg-slate-800 border border-slate-700/50 p-4 font-mono text-xs text-slate-300 overflow-auto max-h-[400px] whitespace-pre-wrap">
                {skill.content}
              </pre>
            </div>
          )}

          {/* Versions */}
          {showVersions && (
            <div className="rounded-lg bg-slate-800/50 border border-slate-700/50 p-3">
              <h4 className="text-sm font-medium text-slate-300 mb-2">版本历史</h4>
              {versions.length === 0 ? (
                <p className="text-xs text-slate-500">暂无版本记录</p>
              ) : (
                <div className="space-y-1">
                  {versions.map((v: any) => (
                    <div key={v.id} className="flex items-center justify-between py-1">
                      <div className="text-xs text-slate-400">
                        {v.message || '自动快照'} — {new Date(v.timestamp).toLocaleString('zh-CN')}
                      </div>
                      <button onClick={() => restoreVersion(v.id)} className="text-xs text-indigo-400 hover:text-indigo-300">
                        恢复
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-5 border-t border-slate-800">
          <button
            onClick={handleDelete}
            className="px-4 py-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg text-sm transition-all"
          >
            删除
          </button>
          <button onClick={onClose} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm text-slate-300">
            关闭
          </button>
        </div>
      </div>
    </div>
  )
}
