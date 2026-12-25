import { Info } from 'lucide-react'
import type { ReactNode } from 'react'

export function DemoNotice({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      role="note"
      className={`flex items-start gap-3 rounded-2xl border border-accent-200 bg-accent-50 px-4 py-3 text-sm leading-relaxed text-ink-700 ${className}`}
    >
      <Info className="mt-0.5 size-4 shrink-0 text-accent-600" aria-hidden />
      <div>{children}</div>
    </div>
  )
}
