export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'accent' | 'danger' | 'whatsapp'
export type ButtonSize = 'sm' | 'md' | 'lg'

const base =
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-150 select-none focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-brand-700 text-white shadow-sm hover:bg-brand-800 focus-visible:outline-brand-500',
  secondary:
    'border border-sand-300 bg-white text-ink-900 hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-brand-500',
  ghost: 'text-ink-700 hover:bg-sand-100 hover:text-ink-900 focus-visible:outline-brand-500',
  accent: 'bg-accent-400 text-ink-900 shadow-sm hover:bg-accent-300 focus-visible:outline-accent-600',
  danger: 'bg-red-600 text-white shadow-sm hover:bg-red-700 focus-visible:outline-red-500',
  whatsapp: 'bg-[#1a8d4a] text-white shadow-sm hover:bg-[#157a3f] focus-visible:outline-[#1a8d4a]',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-sm',
  md: 'h-11 px-5 text-[15px]',
  lg: 'h-12 px-6 text-base',
}

export function buttonClasses(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', extra = ''): string {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`.trim()
}
