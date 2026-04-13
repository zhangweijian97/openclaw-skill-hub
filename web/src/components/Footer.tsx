export function Footer({ onAboutClick }: { onAboutClick: () => void }) {
  return (
    <footer className="mt-12 pt-6 border-t border-slate-800/60 flex items-center justify-between text-xs text-slate-600">
      <span>OpenClaw Skill Hub v0.1.0</span>
      <button onClick={onAboutClick} className="hover:text-slate-400 transition-colors">
        关于
      </button>
    </footer>
  )
}
