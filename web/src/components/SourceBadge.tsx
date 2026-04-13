import { getSourceMeta } from '../sources'

interface SourceBadgeProps {
  source: string
  className?: string
}

export function SourceBadge({ source, className = '' }: SourceBadgeProps) {
  const meta = getSourceMeta(source)
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium ${meta.color.bg} ${meta.color.text} ${className}`}
    >
      <span>{meta.icon}</span>
      <span>{meta.name}</span>
    </span>
  )
}
