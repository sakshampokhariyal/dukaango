/** Builds aria-describedby for a FormField control: its error if shown, otherwise its hint. */
export function describedBy(id: string, error?: string, hint?: unknown): string | undefined {
  if (error) return `${id}-error`
  if (hint) return `${id}-hint`
  return undefined
}
