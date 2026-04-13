import { useState } from 'react'
import type { Stats } from '../hooks/useSkills'

export function AboutModal({ open, onClose, stats, conflictCount }: { open: boolean; onClose: () => void; stats: Stats; conflictCount: number }) {
  if (!open) return null

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-orange-400 flex items-center justify-center text-slate-900 font-bold text-xl shadow-lg shadow-orange-400/20">
            🦞
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-100">OpenClaw Skill Hub</h2>
            <p className="text-xs text-slate-500">v0.1.0</p>
          </div>
        </div>

        <p className="text-sm text-slate-400">
          OpenClaw Agent Skills 可视化管理器。扫描、浏览、编辑、管理你机器上所有 OpenClaw Skills。
        </p>

        <div className="rounded-lg bg-slate-800/50 border border-slate-700/50 p-3 space-y-1 text-xs text-slate-400">
          <div className="flex justify-between"><span>总 Skills</span><span className="text-slate-200">{stats.total}</span></div>
          <div className="flex justify-between"><span>内置</span><span className="text-blue-400">{stats.builtin}</span></div>
          <div className="flex justify-between"><span>插件</span><span className="text-purple-400">{stats.extension}</span></div>
          <div className="flex justify-between"><span>工作区</span><span className="text-green-400">{stats.workspace}</span></div>
          <div className="flex justify-between"><span>冲突</span><span className="text-amber-400">{conflictCount}</span></div>
        </div>

        <p className="text-xs text-slate-600">
          Adapted from Claude Skill Hub by <span className="text-slate-400">@Backtthefuture</span> (MIT License)
        </p>

        <div className="flex justify-end">
          <button onClick={onClose} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm text-slate-300">
            关闭
          </button>
        </div>
      </div>
    </div>
  )
}
