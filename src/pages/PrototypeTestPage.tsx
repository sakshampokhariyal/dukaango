import { ArrowRight, ClipboardCheck, ClipboardCopy, FlaskConical, RotateCcw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Badge } from '../components/ui/Badge'
import { buttonClasses } from '../components/ui/buttonStyles'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import type { TranslationKey } from '../i18n/en'
import { useI18n } from '../i18n/useI18n'
import { copyText } from '../lib/clipboard'

type Outcome = 'done' | 'help' | 'failed'
interface TaskResult {
  outcome?: Outcome
  note: string
}

const STORAGE_KEY = 'nearrvce:test-session'

type TaskId = 'find' | 'price' | 'trust' | 'open' | 'order' | 'create' | 'update' | 'voiceLang'

/**
 * The seven testing questions from the prototype brief, each turned into a task a
 * participant can attempt, plus one for multilingual voice onboarding.
 * Text lives in the dictionaries under kit.<id>.question / .task / .feature.
 */
const TASKS: { id: TaskId; who: 'student' | 'vendor'; to: string }[] = [
  { id: 'find', who: 'student', to: '/student/dashboard' },
  { id: 'price', who: 'student', to: '/student/vendors?category=stationery-printing' },
  { id: 'trust', who: 'student', to: '/student/vendors?category=stationery-printing' },
  { id: 'open', who: 'student', to: '/student/vendors?category=tiffin-food' },
  { id: 'order', who: 'student', to: '/student/vendors/pen-and-paper-co' },
  { id: 'create', who: 'vendor', to: '/vendor/onboarding?voice=1' },
  { id: 'update', who: 'vendor', to: '/vendor/dashboard' },
  { id: 'voiceLang', who: 'vendor', to: '/vendor/onboarding?voice=1' },
]

const OUTCOMES: { value: Outcome; key: TranslationKey; active: string }[] = [
  { value: 'done', key: 'kit.done', active: 'bg-brand-700 text-white ring-brand-700' },
  { value: 'help', key: 'kit.help', active: 'bg-accent-400 text-ink-900 ring-accent-400' },
  { value: 'failed', key: 'kit.failed', active: 'bg-red-600 text-white ring-red-600' },
]

const key = (id: TaskId, part: 'question' | 'task' | 'feature') => `kit.${id}.${part}` as TranslationKey

function load(): Record<string, TaskResult> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, TaskResult>) : {}
  } catch {
    return {}
  }
}

/**
 * Prototype Test Kit — "make it, break it, fix it". A lightweight sheet for
 * running user tests against the seven questions; results stay in this browser.
 */
export function PrototypeTestPage() {
  const { t } = useI18n()
  const [results, setResults] = useState<Record<string, TaskResult>>(load)
  const [confirmClear, setConfirmClear] = useState(false)
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')

  useEffect(() => {
    document.title = t('kit.docTitle')
    return () => {
      document.title = t('app.title')
    }
  }, [t])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(results))
    } catch {
      /* storage unavailable: results just won't persist */
    }
  }, [results])

  function update(id: string, patch: Partial<TaskResult>) {
    setResults((r) => ({ ...r, [id]: { ...r[id], note: r[id]?.note ?? '', ...patch } }))
  }

  const answered = TASKS.filter((task) => results[task.id]?.outcome).length
  const done = TASKS.filter((task) => results[task.id]?.outcome === 'done').length

  const summary = [
    t('kit.summaryTitle'),
    ...TASKS.map((task, i) => {
      const r = results[task.id]
      const outcome = OUTCOMES.find((o) => o.value === r?.outcome)
      const label = outcome ? t(outcome.key) : t('kit.notTested')
      return `${i + 1}. ${t(key(task.id, 'question'))} — ${label}${r?.note ? ` (${r.note})` : ''}`
    }),
  ].join('\n')

  return (
    <div className="container-page pt-8 sm:pt-12">
      <div className="flex items-center gap-2">
        <FlaskConical className="size-5 text-brand-600" aria-hidden />
        <p className="text-sm font-semibold tracking-wide text-brand-600 uppercase">{t('kit.eyebrow')}</p>
      </div>
      <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{t('kit.title')}</h1>
      <p className="mt-3 max-w-3xl text-lg text-ink-500">
        {t('kit.centralLabel')} <strong className="text-ink-900">{t('kit.central')}</strong> {t('kit.instructions')}
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Badge tone="brand">{t('kit.tested', { n: answered, total: TASKS.length })}</Badge>
        <Badge tone="success">{t('kit.completedUnaided', { n: done })}</Badge>
        <button
          type="button"
          className={buttonClasses('secondary', 'sm')}
          onClick={async () => {
            if (await copyText(summary)) {
              setCopyState('copied')
              window.setTimeout(() => setCopyState('idle'), 2000)
            } else {
              setCopyState('failed')
            }
          }}
        >
          {copyState === 'copied' ? (
            <ClipboardCheck className="size-4" aria-hidden />
          ) : (
            <ClipboardCopy className="size-4" aria-hidden />
          )}
          {copyState === 'copied' ? t('kit.copied') : t('kit.copy')}
        </button>
        <button
          type="button"
          className={buttonClasses('ghost', 'sm')}
          onClick={() => (Object.keys(results).length ? setConfirmClear(true) : setResults({}))}
        >
          <RotateCcw className="size-4" aria-hidden />
          {t('kit.newParticipant')}
        </button>
      </div>

      {copyState === 'failed' && (
        <div role="alert" className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">{t('kit.copyFailed')}</p>
          <pre className="mt-2 font-sans whitespace-pre-wrap text-ink-700 select-all">{summary}</pre>
        </div>
      )}

      <ol className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {TASKS.map((task, i) => {
          const r = results[task.id]
          return (
            <li key={task.id} className="card flex flex-col p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="grid size-8 place-items-center rounded-full bg-brand-50 font-display font-bold text-brand-700">
                  {i + 1}
                </span>
                <Badge tone={task.who === 'student' ? 'info' : 'accent'}>
                  {task.who === 'student' ? t('kit.student') : t('kit.vendor')}
                </Badge>
                <span className="text-xs text-ink-400">{t('kit.tests', { feature: t(key(task.id, 'feature')) })}</span>
              </div>
              <h2 className="mt-3 font-sans text-lg font-bold">{t(key(task.id, 'question'))}</h2>
              <p className="mt-1 text-[15px] text-ink-700">
                <span className="font-semibold">{t('kit.task')}</span> “{t(key(task.id, 'task'))}”
              </p>
              <Link
                to={task.to}
                className="mt-2 inline-flex items-center gap-1 self-start text-sm font-semibold text-brand-700 hover:underline"
              >
                {t('kit.openStart')} <ArrowRight className="size-3.5" aria-hidden />
              </Link>
              <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={t('kit.resultFor', { n: i + 1 })}>
                {OUTCOMES.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    aria-pressed={r?.outcome === o.value}
                    onClick={() => update(task.id, { outcome: r?.outcome === o.value ? undefined : o.value })}
                    className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1 ring-inset transition-colors ${
                      r?.outcome === o.value ? o.active : 'bg-white text-ink-700 ring-sand-300 hover:bg-sand-50'
                    }`}
                  >
                    {t(o.key)}
                  </button>
                ))}
              </div>
              <label htmlFor={`note-${task.id}`} className="sr-only">
                {t('kit.notesFor', { n: i + 1 })}
              </label>
              <textarea
                id={`note-${task.id}`}
                value={r?.note ?? ''}
                onChange={(e) => update(task.id, { note: e.target.value })}
                rows={2}
                placeholder={t('kit.notePlaceholder')}
                className="field-input mt-3 resize-y text-sm"
              />
            </li>
          )
        })}
      </ol>
      <p className="mt-6 text-sm text-ink-500">{t('kit.footer')}</p>
      <ConfirmDialog
        open={confirmClear}
        title={t('kit.clear.title')}
        description={t('kit.clear.body')}
        confirmLabel={t('kit.clear.confirm')}
        cancelLabel={t('kit.clear.cancel')}
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          setResults({})
          setConfirmClear(false)
        }}
      />
    </div>
  )
}
