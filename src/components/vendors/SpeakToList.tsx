import { CircleAlert, Info, Mic, MicOff, Sparkles, Wand2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { getCategory } from '../../data/categories'
import { getLanguage, type Lang } from '../../i18n/store'
import { useI18n } from '../../i18n/useI18n'
import { formatSlot } from '../../lib/hours'
import { SPEECH_EXAMPLES, parseListingSpeech, type ParsedListing } from '../../lib/speechParser'
import { formatPrice, formatUnit } from '../../lib/vendorUtils'
import { LanguageSwitcher } from '../layout/LanguageSwitcher'
import { buttonClasses } from '../ui/buttonStyles'

/* Minimal typings for the Web Speech API (not in TypeScript's DOM lib everywhere). */
interface SpeechAlternative {
  transcript: string
}
interface SpeechResult {
  isFinal: boolean
  0: SpeechAlternative
}
interface SpeechResultEvent {
  resultIndex: number
  results: { length: number; [index: number]: SpeechResult }
}
interface SpeechErrorEvent {
  error: string
}
interface Recognizer {
  lang: string
  continuous: boolean
  interimResults: boolean
  start: () => void
  stop: () => void
  abort: () => void
  onstart: (() => void) | null
  onresult: ((e: SpeechResultEvent) => void) | null
  onerror: ((e: SpeechErrorEvent) => void) | null
  onend: (() => void) | null
}
type RecognizerConstructor = new () => Recognizer

/** SpeechRecognition (standard) or webkitSpeechRecognition (Chrome, Edge, Safari). */
function getRecognizer(): RecognizerConstructor | null {
  const w = window as unknown as { SpeechRecognition?: RecognizerConstructor; webkitSpeechRecognition?: RecognizerConstructor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

type MicState = 'idle' | 'starting' | 'listening'

/** Sentence separator appended after each final result: Hindi uses the danda. */
const SEPARATOR: Record<Lang, string> = { en: '.', kn: '.', hi: '।' }

interface SpeakToListProps {
  onApply: (parsed: ParsedListing) => void
  autoFocus?: boolean
}

/**
 * Solution 2A — Speak-to-List (voice-first onboarding) in English, Kannada and
 * Hindi. Speech recognition uses the selected language (en-IN / kn-IN / hi-IN)
 * and never silently falls back to another language. Simple rules extract the
 * name, prices, location and hours; the vendor reviews everything before saving.
 * Typing works everywhere, including browsers without speech recognition.
 */
export function SpeakToList({ onApply, autoFocus = false }: SpeakToListProps) {
  const { t, lang, locale } = useI18n()
  const Recognizer = useMemo(() => getRecognizer(), [])
  const supported = Recognizer !== null
  const [transcript, setTranscript] = useState('')
  const [interim, setInterim] = useState('')
  const [mic, setMic] = useState<MicState>('idle')
  // The error code, not its text, so the message follows a language change.
  const [errorCode, setErrorCode] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [recordingLocale, setRecordingLocale] = useState<string | null>(null)
  const recognizerRef = useRef<Recognizer | null>(null)
  const textRef = useRef<HTMLTextAreaElement>(null)
  const languageName = getLanguage(lang).nativeName

  const parsed = useMemo(() => parseListingSpeech(transcript, lang), [transcript, lang])
  const found =
    (parsed.name ? 1 : 0) + (parsed.category ? 1 : 0) + (parsed.location ? 1 : 0) + (parsed.hours ? 1 : 0) + parsed.services.length

  useEffect(() => {
    if (autoFocus) textRef.current?.scrollIntoView({ block: 'center' })
  }, [autoFocus])

  // Stop listening if the component unmounts mid-recording.
  useEffect(() => () => recognizerRef.current?.abort(), [])

  // The recognition language is fixed when recording starts. If the vendor switches
  // language mid-recording, stop and ask them to start again in the new language.
  const lastLocale = useRef(locale)
  useEffect(() => {
    if (lastLocale.current === locale) return
    lastLocale.current = locale
    if (recognizerRef.current && mic !== 'idle') {
      recognizerRef.current.abort()
      recognizerRef.current = null
      setMic('idle')
      setInterim('')
      setNotice(t('speak.langChanged', { language: languageName }))
    }
  }, [locale, mic, t, languageName])

  function errorText(code: string): string {
    switch (code) {
      case 'not-allowed':
        return t('speak.err.notAllowed')
      case 'service-not-allowed':
        return t('speak.err.service')
      case 'no-speech':
        return t('speak.err.noSpeech')
      case 'audio-capture':
        return t('speak.err.audio')
      case 'network':
        return t('speak.err.network')
      case 'start':
        return t('speak.err.start')
      case 'language-not-supported':
        return t('speak.err.language', { language: languageName, code: locale })
      default:
        return t('speak.err.generic', { code })
    }
  }

  function start() {
    if (!Recognizer) return
    setErrorCode(null)
    setNotice(null)
    const rec = new Recognizer()
    rec.lang = locale // en-IN, kn-IN or hi-IN — never replaced with another language on failure
    rec.continuous = true
    rec.interimResults = true
    rec.onstart = () => setMic('listening')
    rec.onresult = (e) => {
      let finalText = ''
      let interimText = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i]
        if (r.isFinal) finalText += r[0].transcript
        else interimText += r[0].transcript
      }
      if (finalText.trim()) {
        const sep = SEPARATOR[lang]
        setTranscript((prev) => `${prev}${prev && !/\s$/.test(prev) ? ' ' : ''}${finalText.trim()}${sep}`)
      }
      setInterim(interimText)
    }
    rec.onerror = (e) => {
      if (e.error !== 'aborted') setErrorCode(e.error)
    }
    rec.onend = () => {
      setMic('idle')
      setInterim('')
      if (recognizerRef.current === rec) recognizerRef.current = null
    }
    recognizerRef.current = rec
    setRecordingLocale(locale)
    try {
      setMic('starting')
      rec.start()
    } catch {
      setMic('idle')
      setErrorCode('start')
    }
  }

  function stop() {
    recognizerRef.current?.stop()
  }

  const examples = SPEECH_EXAMPLES[lang]
  const active = mic !== 'idle'

  return (
    <section
      aria-labelledby="speak-title"
      data-recognition-lang={locale}
      className="overflow-hidden rounded-[var(--radius-card)] border border-brand-200 bg-brand-50/60 shadow-card"
    >
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:p-7">
        <div className="flex-1">
          <p className="flex items-center gap-2 text-sm font-semibold tracking-wide text-brand-700 uppercase">
            <Sparkles className="size-4" aria-hidden />
            {t('speak.brand')}
          </p>
          <h2 id="speak-title" className="mt-1 text-2xl font-bold">
            {t('speak.title')}
          </h2>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-700">{t('speak.intro')}</p>
          <div className="mt-4">
            <p className="mb-2 text-sm font-semibold text-ink-700">{t('speak.chooseLanguage')}</p>
            <LanguageSwitcher variant="full" label={t('speak.chooseLanguage')} />
            <p className="mt-2 text-sm text-ink-500">
              {t('speak.recognitionLang', { language: languageName, code: locale })}
            </p>
          </div>
        </div>
        {supported ? (
          <div className="flex flex-col items-center gap-2 self-center">
            <button
              type="button"
              onClick={active ? stop : start}
              className={`group relative grid size-20 shrink-0 place-items-center rounded-full text-white shadow-lift transition-colors ${
                active ? 'bg-red-600 hover:bg-red-700' : 'bg-brand-700 hover:bg-brand-800'
              }`}
              aria-pressed={active}
              aria-label={active ? t('speak.stop') : t('speak.start', { language: languageName })}
            >
              {mic === 'listening' && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-red-500/40" />}
              {active ? <MicOff className="relative size-8" /> : <Mic className="size-8" />}
            </button>
            <span className="max-w-32 text-center text-xs font-semibold text-ink-700">
              {active ? t('speak.tapToStop') : t('speak.tapToSpeak')}
            </span>
          </div>
        ) : (
          <p className="rounded-2xl bg-white px-4 py-3 text-sm text-ink-700 ring-1 ring-sand-200 sm:max-w-60" role="note">
            {t('speak.unsupported')}
          </p>
        )}
      </div>

      <div className="border-t border-brand-100 bg-white p-5 sm:p-7">
        {mic === 'starting' && (
          <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink-700" role="status">
            <span className="size-2 animate-pulse rounded-full bg-accent-500" aria-hidden />
            {t('speak.starting')}
          </p>
        )}
        {mic === 'listening' && (
          <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-red-700" role="status">
            <span className="size-2 animate-pulse rounded-full bg-red-600" aria-hidden />
            {t('speak.listening', {
              language: getLanguage(lang).nativeName,
              code: recordingLocale ?? locale,
            })}
          </p>
        )}
        {notice && (
          <p className="mb-3 flex items-start gap-2 rounded-xl bg-accent-50 px-3 py-2 text-sm text-ink-700" role="status">
            <Info className="mt-0.5 size-4 shrink-0 text-accent-600" aria-hidden />
            {notice}
          </p>
        )}
        <label htmlFor="speech-text" className="field-label">
          {supported ? t('speak.heard') : t('speak.describe')}
        </label>
        <textarea
          id="speech-text"
          ref={textRef}
          lang={locale}
          value={transcript + (interim ? `${transcript ? ' ' : ''}${interim}` : '')}
          onChange={(e) => {
            setInterim('')
            setTranscript(e.target.value)
          }}
          rows={4}
          placeholder={t('speak.placeholder')}
          className="field-input resize-y"
        />
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-ink-500">{t('speak.tryExample')}</span>
          {examples.map((text, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setTranscript(text)}
              className="rounded-full border border-sand-300 px-3 py-1 font-medium text-ink-700 hover:border-brand-300 hover:bg-brand-50"
            >
              {t(i === 0 ? 'speak.example.stationery' : i === 1 ? 'speak.example.tiffin' : 'speak.example.cobbler')}
            </button>
          ))}
          {transcript && (
            <button
              type="button"
              onClick={() => setTranscript('')}
              className="rounded-full px-3 py-1 font-medium text-ink-500 hover:bg-sand-100"
            >
              {t('common.clear')}
            </button>
          )}
        </div>
        {errorCode && (
          <p className="field-error" role="alert">
            <CircleAlert className="size-4 shrink-0" aria-hidden />
            {errorText(errorCode)}
          </p>
        )}

        {transcript.trim() && (
          <div className="mt-5 rounded-2xl bg-sand-50 p-4 ring-1 ring-sand-200 ring-inset" aria-live="polite">
            <p className="text-sm font-semibold text-ink-700">
              {found > 0 ? t('speak.understood', { count: found }) : t('speak.nothingFound')}
            </p>
            {found > 0 && (
              <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
                {parsed.name && (
                  <>
                    <dt className="text-ink-500">{t('speak.field.name')}</dt>
                    <dd className="font-semibold">{parsed.name}</dd>
                  </>
                )}
                {parsed.category && (
                  <>
                    <dt className="text-ink-500">{t('speak.field.category')}</dt>
                    <dd className="font-semibold">{getCategory(parsed.category).label}</dd>
                  </>
                )}
                {parsed.location && (
                  <>
                    <dt className="text-ink-500">{t('speak.field.location')}</dt>
                    <dd className="font-semibold">{parsed.location}</dd>
                  </>
                )}
                {parsed.hours && (
                  <>
                    <dt className="text-ink-500">{t('speak.field.hours')}</dt>
                    <dd className="font-semibold">{formatSlot(parsed.hours)}</dd>
                  </>
                )}
                {parsed.services.length > 0 && (
                  <>
                    <dt className="text-ink-500">{t('speak.field.prices')}</dt>
                    <dd>
                      <ul className="space-y-0.5">
                        {parsed.services.map((s) => (
                          <li key={s.name} className="flex justify-between gap-4 sm:max-w-sm">
                            <span>{s.name}</span>
                            <span className="font-semibold tabular-nums">
                              {formatPrice(s.price)}{' '}
                              {s.unit && <span className="font-normal text-ink-500">{formatUnit(s.unit)}</span>}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </>
                )}
              </dl>
            )}
            {found === 0 && <p className="mt-1 text-sm text-ink-500">{t('speak.hint')}</p>}
            <button
              type="button"
              disabled={found === 0}
              onClick={() => onApply(parsed)}
              className={buttonClasses('primary', 'md', 'mt-4')}
            >
              <Wand2 className="size-4" aria-hidden />
              {t('speak.apply')}
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
