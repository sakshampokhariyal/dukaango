import type { ReactNode } from 'react'

type Tone = 'brand' | 'accent' | 'neutral' | 'success' | 'muted' | 'info'

const tones: Record<Tone, string> = {
  brand: 'bg-brand-50 text-brand-700 ring-brand-200',
  accent: 'bg-accent-100 text-accent-700 ring-accent-200',
  neutral: 'bg-white text-ink-700 ring-sand-300',
  success: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  muted: 'bg-sand-100 text-ink-500 ring-sand-300',
  info: 'bg-sky-50 text-sky-800 ring-sky-200',
}

interface BadgeProps {
  tone?: Tone
  icon?: ReactNode
  children: ReactNode
  className?: string
  title?: string
}

export function Badge({ tone = 'neutral', icon, children, className = '', title }: BadgeProps) {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ring-1 ring-inset ${tones[tone]} ${className}`}
    >
      {icon}
      {children}
    </span>
  )
}
