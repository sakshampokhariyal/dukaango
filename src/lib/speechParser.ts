import { CATEGORIES } from '../data/categories'
import { toLatinDigits } from '../i18n/digits'
import type { Lang } from '../i18n/store'
import type { CategoryId, OpeningSlot } from '../types/vendor'

/**
 * Rule-based extraction for Speak-to-List, in English, Kannada and Hindi.
 * It understands simple sentences such as:
 *
 *   EN  "My shop is Ravi Stationery. Notebooks cost 40 rupees and pens cost 10 rupees."
 *   KN  "ನನ್ನ ಅಂಗಡಿಯ ಹೆಸರು ರವಿ ಸ್ಟೇಷನರಿ. ನೋಟ್\u200cಬುಕ್ ನಲವತ್ತು ರೂಪಾಯಿ ಮತ್ತು ಪೆನ್ ಹತ್ತು ರೂಪಾಯಿ."
 *   HI  "मेरी दुकान का नाम रवि स्टेशनरी है। नोटबुक चालीस रुपये और पेन दस रुपये का है।"
 *
 * It is deliberately simple (no AI or external API) and keeps the vendor's own
 * words and script for item names. The vendor always reviews and edits the
 * result before saving. Prices are stored with Latin digits.
 */
export interface ParsedService {
  name: string
  price: number
  unit?: string
}

export interface ParsedListing {
  name?: string
  category?: CategoryId
  location?: string
  hours?: OpeningSlot
  services: ParsedService[]
}

const INDIC = /[ಀ-೿ऀ-ॿ]/

/* ------------------------------------------------------------------ */
/* Number words                                                        */
/* ------------------------------------------------------------------ */

const EN_NUMBERS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70,
  eighty: 80, ninety: 90,
}

/** "one hundred fifty" -> "150", "twenty five" -> "25". Leaves other words untouched. */
export function wordsToDigits(text: string): string {
  const pattern = new RegExp(
    `\\b(?:(?:${Object.keys(EN_NUMBERS).join('|')}|hundred|thousand|and)\\b[\\s-]*)+`,
    'gi',
  )
  return text.replace(pattern, (match) => {
    const words = match.toLowerCase().split(/[\s-]+/).filter((w) => w && w !== 'and')
    if (words.length === 0 || !words.some((w) => w in EN_NUMBERS)) return match
    let total = 0
    let current = 0
    for (const w of words) {
      if (w in EN_NUMBERS) current += EN_NUMBERS[w]
      else if (w === 'hundred') current = (current || 1) * 100
      else if (w === 'thousand') {
        total += (current || 1) * 1000
        current = 0
      }
    }
    // Keep the trailing "and" (e.g. "forty and pens") as a word, not a number.
    const keepAnd = /\band[\s-]*$/i.test(match) ? ' and ' : /\s$/.test(match) ? ' ' : ''
    return `${total + current}${keepAnd}`
  })
}

/** Kannada number words, including common joined forms like ಇಪ್ಪತ್ತೈದು (25). */
const KN_NUMBERS: Record<string, number> = (() => {
  const units: [string, number][] = [
    ['ಒಂದು', 1], ['ಎರಡು', 2], ['ಮೂರು', 3], ['ನಾಲ್ಕು', 4], ['ಐದು', 5],
    ['ಆರು', 6], ['ಏಳು', 7], ['ಎಂಟು', 8], ['ಒಂಬತ್ತು', 9],
  ]
  const map: Record<string, number> = Object.fromEntries(units)
  Object.assign(map, {
    'ಸೊನ್ನೆ': 0, 'ಹತ್ತು': 10, 'ಹನ್ನೊಂದು': 11, 'ಹನ್ನೆರಡು': 12, 'ಹದಿಮೂರು': 13, 'ಹದಿನಾಲ್ಕು': 14,
    'ಹದಿನೈದು': 15, 'ಹದಿನಾರು': 16, 'ಹದಿನೇಳು': 17, 'ಹದಿನೆಂಟು': 18, 'ಹತ್ತೊಂಬತ್ತು': 19,
    'ಇನ್ನೂರು': 200, 'ಮುನ್ನೂರು': 300, 'ನಾನೂರು': 400, 'ಐನೂರು': 500, 'ಆರುನೂರು': 600,
    'ಏಳುನೂರು': 700, 'ಎಂಟುನೂರು': 800, 'ಒಂಬೈನೂರು': 900,
  })
  const tens: [string, number][] = [
    ['ಇಪ್ಪತ್ತು', 20], ['ಮೂವತ್ತು', 30], ['ನಲವತ್ತು', 40], ['ಐವತ್ತು', 50],
    ['ಅರವತ್ತು', 60], ['ಎಪ್ಪತ್ತು', 70], ['ಎಂಬತ್ತು', 80], ['ತೊಂಬತ್ತು', 90],
  ]
  // Independent vowel at the start of a unit word -> the vowel sign it becomes when joined.
  const SIGN: Record<string, string> = { 'ಒ': 'ೊ', 'ಎ': 'ೆ', 'ಐ': 'ೈ', 'ಆ': 'ಾ', 'ಏ': 'ೇ' }
  for (const [word, value] of tens) {
    map[word] = value
    const stem = word.slice(0, -1) // drop the final vowel sign ು: ಇಪ್ಪತ್ತು -> ಇಪ್ಪತ್ತ
    for (const [unit, n] of units) {
      const first = unit[0]
      const joined = SIGN[first] ? stem + SIGN[first] + unit.slice(1) : stem.slice(0, -1) + unit // ಇಪ್ಪತ್ + ಮೂರು
      map[joined] = value + n
    }
  }
  return map
})()

/** Hindi numbers 1–99 are irregular, so they are listed in full. */
const HI_NUMBER_LIST = `
शून्य 0|एक 1|दो 2|तीन 3|चार 4|पांच 5|पाँच 5|छह 6|छः 6|छे 6|सात 7|आठ 8|नौ 9|दस 10|ग्यारह 11|बारह 12|तेरह 13|चौदह 14|
पंद्रह 15|पन्द्रह 15|सोलह 16|सत्रह 17|अठारह 18|उन्नीस 19|बीस 20|इक्कीस 21|बाईस 22|तेईस 23|चौबीस 24|पच्चीस 25|
छब्बीस 26|सत्ताईस 27|अट्ठाईस 28|अठाईस 28|उनतीस 29|तीस 30|इकतीस 31|इकत्तीस 31|बत्तीस 32|तैंतीस 33|चौंतीस 34|पैंतीस 35|
छत्तीस 36|सैंतीस 37|अड़तीस 38|उनतालीस 39|चालीस 40|इकतालीस 41|बयालीस 42|तैंतालीस 43|चवालीस 44|पैंतालीस 45|
छियालीस 46|सैंतालीस 47|अड़तालीस 48|उनचास 49|पचास 50|इक्यावन 51|बावन 52|तिरपन 53|चौवन 54|पचपन 55|छप्पन 56|
सत्तावन 57|अट्ठावन 58|उनसठ 59|साठ 60|इकसठ 61|बासठ 62|तिरसठ 63|चौंसठ 64|पैंसठ 65|छियासठ 66|सड़सठ 67|अड़सठ 68|
उनहत्तर 69|सत्तर 70|इकहत्तर 71|बहत्तर 72|तिहत्तर 73|चौहत्तर 74|पचहत्तर 75|छिहत्तर 76|सतहत्तर 77|अठहत्तर 78|
उन्यासी 79|उनासी 79|अस्सी 80|इक्यासी 81|बयासी 82|तिरासी 83|चौरासी 84|पचासी 85|छियासी 86|सत्तासी 87|अट्ठासी 88|
नवासी 89|नब्बे 90|इक्यानवे 91|बानवे 92|तिरानवे 93|चौरानवे 94|पचानवे 95|छियानवे 96|सत्तानवे 97|अट्ठानवे 98|निन्यानवे 99|
डेढ़ 1.5|ढाई 2.5`
const HI_NUMBERS: Record<string, number> = Object.fromEntries(
  HI_NUMBER_LIST.split('|')
    .map((p) => p.trim().split(/\s+/))
    .filter((p) => p.length === 2)
    .map(([w, n]) => [w.normalize('NFC'), Number(n)]),
)

const HUNDRED = new Set(['hundred', 'ನೂರು', 'ನೂರ', 'सौ'])
const THOUSAND = new Set(['thousand', 'ಸಾವಿರ', 'ಸಾವಿರದ', 'ಸಾವಿರ', 'हज़ार', 'हजार'])

/** Converts runs of Kannada/Hindi number words into digits, token by token. */
function indicWordsToDigits(text: string): string {
  const tokens = text.split(/(\s+|[.,!?;:])/)
  const out: string[] = []
  let run: string[] = []
  const valueOf = (w: string) => KN_NUMBERS[w] ?? HI_NUMBERS[w]
  const isNumberWord = (w: string) => valueOf(w) !== undefined || HUNDRED.has(w) || THOUSAND.has(w)

  const flush = () => {
    if (run.length === 0) return
    const words = run.filter((w) => w.trim())
    if (!words.some((w) => valueOf(w) !== undefined || HUNDRED.has(w))) {
      out.push(...run)
    } else {
      let total = 0
      let current = 0
      for (const w of words) {
        const v = valueOf(w)
        if (v !== undefined) current += v
        else if (HUNDRED.has(w)) current = (current || 1) * 100
        else if (THOUSAND.has(w)) {
          total += (current || 1) * 1000
          current = 0
        }
      }
      const trailing = /\s$/.test(run[run.length - 1]) ? ' ' : ''
      out.push(String(Math.round((total + current) * 100) / 100) + trailing)
    }
    run = []
  }

  for (const tok of tokens) {
    if (isNumberWord(tok.normalize('NFC'))) run.push(tok.normalize('NFC'))
    else if (/^\s+$/.test(tok) && run.length > 0) run.push(tok)
    else {
      flush()
      out.push(tok)
    }
  }
  flush()
  return out.join('')
}

/** Shared normalisation: digits, number words, rupee words, "and", Hindi full stop. */
function normalizeSpeech(input: string): string {
  let text = toLatinDigits(input.normalize('NFC')).replace(/\s+/g, ' ').trim()
  text = text.replace(/[।॥]/g, '.')
  text = indicWordsToDigits(text)
  text = wordsToDigits(text)
  // Rupee words -> " rupees " (keeps "for"-style suffixes like ರೂಪಾಯಿಗೆ out of item names).
  text = text
    .replace(/ರೂಪಾಯಿ[^\s.,!?;]*|ರೂ\.(?=\s|$)/g, ' rupees ')
    .replace(/रुपय[^\s.,!?;]*|रुपए[^\s.,!?;]*|रुपया|रु\.(?=\s|$)/g, ' rupees ')
  // "and" in Kannada and Hindi.
  text = text.replace(/(^|\s)(ಮತ್ತು|ಹಾಗೂ|और|तथा|एवं)(?=\s|$)/g, '$1and')
  return text.replace(/\s+/g, ' ').replace(/\s+([.,!?])/g, '$1').trim()
}

/* ------------------------------------------------------------------ */
/* Services and prices                                                 */
/* ------------------------------------------------------------------ */

const UNIT_PATTERNS: [RegExp, string][] = [
  [/\b(?:per|a|each|for one|for each)\s+(page|sheet|copy)s?\b/i, 'per page'],
  [/\b(?:per|a)\s+(kg|kilo|kilogram)s?\b/i, 'per kg'],
  [/\b(?:per|a)\s+(plate)s?\b/i, 'per plate'],
  [/\b(?:per|a)\s+(meal)s?\b/i, 'per meal'],
  [/\b(?:per|a)\s+(month)s?\b/i, 'per month'],
  [/\b(?:per|a)\s+(piece|item|pair|book|cup|hour|day|week|set)s?\b/i, 'per $1'],
  [/\beach\b/i, 'each'],
  [/\bonwards\b|\bstarting\b/i, 'starting'],
  // Kannada
  [/ಪ್ರತಿ\s*(?:ಪುಟ|ಪೇಜ್|ಹಾಳೆ)(?:ಕ್ಕೆ|ಗೆ)?|(?:ಪುಟ|ಪೇಜ್|ಹಾಳೆ)(?:ಕ್ಕೆ|ಗೆ)/, 'per page'],
  [/ಕೆಜಿ|ಕಿಲೋ/, 'per kg'],
  [/ಪ್ಲೇಟ್/, 'per plate'],
  [/ಪ್ರತಿ\s*ತಿಂಗಳ(?:ು|ಿಗೆ)|ತಿಂಗಳಿಗೆ/, 'per month'],
  [/ಪ್ರತಿ\s*ಜೋಡಿ(?:ಗೆ)?|ಜೋಡಿಗೆ/, 'per pair'],
  [/ಪ್ರತಿ\s*ಊಟ(?:ಕ್ಕೆ)?|ಊಟಕ್ಕೆ/, 'per meal'],
  [/ಇಂದ\s*ಶುರು|ಪ್ರಾರಂಭ/, 'starting'],
  // Hindi
  [/प्रति\s*(?:पेज|पन्ना|पृष्ठ|पेपर)|हर\s*(?:पेज|पन्ना)|(?:पेज|पन्ने)\s*का/, 'per page'],
  [/किलो/, 'per kg'],
  [/प्लेट/, 'per plate'],
  [/महीन[ाे]|प्रति\s*माह/, 'per month'],
  [/जोड़ी|जोड़ा|जोडी|जोडा/, 'per pair'],
  [/से\s*शुरू|शुरुआत/, 'starting'],
]

const PRICE = String.raw`(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d{1,2})?)\s*(?:rupees?|rs\.?|bucks|₹|\/-)?`

function cleanItemName(raw: string): string {
  let name = raw
    .replace(/^(?:and|also|plus|then)\s+/i, '')
    .replace(
      /^(?:we|i)\s+(?:also\s+)?(?:sell|have|offer|do|make|provide|serve|charge for|stock|repair|fix)\s+/i,
      '',
    )
    .replace(/^(?:selling|offering|serving|our|the|a|an)\s+/i, '')
    .replace(/\b(?:costs?|is|are|at|for|price|priced)\s*$/i, '')
    .replace(/[^\p{L}\p{M}\p{N}&/'\- \u200c\u200d]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (name.length > 60) name = name.slice(0, 60).trim()
  return name ? name.charAt(0).toUpperCase() + name.slice(1) : ''
}

/** Item names in Kannada/Hindi: keep the vendor's script, drop filler words around the item. */
function cleanIndicItemName(raw: string): string {
  let name = raw.replace(/[^\p{L}\p{M}\p{N}&/'\- \u200c\u200d]/gu, ' ').replace(/\s+/g, ' ').trim()
  const leading = [
    /^and\s+/, /^\d+\s+/,
    /^(?:ನಾವು|ನಮ್ಮಲ್ಲಿ|ನಮ್ಮ ಅಂಗಡಿಯಲ್ಲಿ|ಇಲ್ಲಿ|ಹಾಗೆಯೇ|ಜೊತೆಗೆ)\s+/,
    /^(?:हम|हमारे यहाँ|हमारे यहां|हमारी दुकान में|यहाँ|यहां|साथ ही|और)\s+/,
  ]
  const trailing = [
    /\s*(?:ಬೆಲೆ|ದರ|ಅನ್ನು|ಅದು|ಇದೆ|ಆಗುತ್ತದೆ|ಕೊಡುತ್ತೇವೆ|ಮಾರುತ್ತೇವೆ)$/,
    // "for" suffix on borrowed words ending in a consonant (ಪೆನ್\u200cಗೆ -> ಪೆನ್),
    // but not native words that just end in ಗೆ (ಹೊಲಿಗೆ = stitching).
    /(?<=[್\u200c])ಗೆ$/,
    /[\u200c\u200d]+$/,
    /\s*(?:की कीमत|का दाम|का रेट|की कीमत है|कीमत|दाम|रेट|मिलता है|मिलती है|है|हैं|का|की|के|में)$/,
    /\s+(?:cost|costs|is|are|for|at)$/i,
  ]
  for (let i = 0; i < 4; i++) {
    for (const p of leading) name = name.replace(p, '')
    for (const p of trailing) name = name.replace(p, '').trim()
  }
  return name.slice(0, 60).trim()
}

function detectUnit(clause: string): string | undefined {
  for (const [pattern, unit] of UNIT_PATTERNS) {
    const m = clause.match(pattern)
    if (m) return unit.replace('$1', (m[1] ?? '').toLowerCase())
  }
  return undefined
}

function stripUnitPhrases(clause: string): string {
  return UNIT_PATTERNS.reduce((text, [pattern]) => text.replace(pattern, ' '), clause)
}

function parseEnglishClause(text: string): ParsedService | null {
  // Skip clauses that are clearly about time, not price.
  if (/\b(am|pm|o'?clock)\b/i.test(text) && !/rupee|rs|₹/i.test(text)) return null

  const unit = detectUnit(text)
  const withoutUnit = text
    .replace(/\b(?:per|a|each)\s+\w+\b\s*$/i, '')
    .replace(/\bonwards\b|\bstarting( from| at)?\b/gi, '')

  // "notebooks for 40 rupees" / "pens at ₹10" / "notebooks cost 40 rupees"
  let m = withoutUnit.match(new RegExp(`^(.*?)\\s*(?:for|at|is|are|costs?|-|:|=)?\\s*${PRICE}\\s*(.*)$`, 'i'))
  if (m && m[1].trim()) {
    const name = cleanItemName(m[1])
    const price = Number(m[2])
    if (name && Number.isFinite(price)) return { name, price, ...(unit ? { unit } : {}) }
  }
  // "40 rupees for notebooks"
  m = withoutUnit.match(new RegExp(`^${PRICE}\\s*(?:for|per)?\\s*(.+)$`, 'i'))
  if (m) {
    const name = cleanItemName(m[2].replace(/\b(?:per|a|each)\s+\w+$/i, ''))
    const price = Number(m[1])
    if (name && Number.isFinite(price)) return { name, price, ...(unit ? { unit } : {}) }
  }
  return null
}

function parseIndicClause(text: string): ParsedService | null {
  // Clauses about time ("9 ಗಂಟೆ", "9 बजे") are not prices unless rupees are mentioned.
  if (/ಗಂಟೆ|ರಿಂದ|ವರೆಗೆ|बजे|से .* तक/.test(text) && !/rupees|₹/.test(text)) return null
  const unit = detectUnit(text)
  const body = stripUnitPhrases(text)

  // "<item> 40 rupees …" (the usual Kannada/Hindi order) or "<item> ₹40"
  let m = body.match(/^(.*?)\s*(?:₹\s*)?(\d+(?:\.\d{1,2})?)\s*(?:rupees|₹|\/-)(.*)$/) ??
    body.match(/^(.*?)\s*₹\s*(\d+(?:\.\d{1,2})?)(.*)$/)
  if (m && m[1].trim()) {
    const name = cleanIndicItemName(m[1])
    if (name) return { name, price: Number(m[2]), ...(unit ? { unit } : {}) }
  }
  // "40 rupees <item>" / "40 रुपये में <item>" / "40 ರೂಪಾಯಿಗೆ <item>"
  m = body.match(/^(?:₹\s*)?(\d+(?:\.\d{1,2})?)\s*rupees\s*(?:में|ಗೆ|ಕ್ಕೆ)?\s*(.+)$/)
  if (m) {
    const name = cleanIndicItemName(m[2])
    if (name) return { name, price: Number(m[1]), ...(unit ? { unit } : {}) }
  }
  // "<item> 40" with no currency word, only if the clause ends on the number.
  m = body.match(/^(.*?\p{L}[\p{L}\p{M}\s\u200c]*?)\s+(\d+(?:\.\d{1,2})?)\s*$/u)
  if (m) {
    const name = cleanIndicItemName(m[1])
    if (name) return { name, price: Number(m[2]), ...(unit ? { unit } : {}) }
  }
  return null
}

function parseServiceClause(clause: string): ParsedService | null {
  const text = clause.trim()
  if (!/\d/.test(text)) return null
  return INDIC.test(text) ? parseIndicClause(text) : parseEnglishClause(text)
}

/* ------------------------------------------------------------------ */
/* Name, location, hours, category                                     */
/* ------------------------------------------------------------------ */

function titleCase(text: string): string {
  return text
    .split(/\s+/)
    .map((w) => (w.length <= 2 && /^(of|and|&)$/i.test(w) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ')
}

const SHOP_WORDS_EN =
  /\b(?:centre|center|stores?|shop|xerox|tailors?|stationery|works|mart|canteen|hotel|laundry|kitchen|cycles?|mobiles?|electronics|traders|enterprises|corner|point)$/i
const SHOP_WORDS_INDIC =
  /(?:ಸ್ಟೇಷನರಿ|ಸ್ಟೋರ್ಸ್|ಸ್ಟೋರ್|ಅಂಗಡಿ|ಹೋಟೆಲ್|ಕ್ಯಾಂಟೀನ್|ಸೆಂಟರ್|ಟೈಲರ್ಸ್|ವರ್ಕ್ಸ್|ಜೆರಾಕ್ಸ್|ಮಾರ್ಟ್|ಸ್ಟೇಷನರಿ|स्टेशनरी|स्टोर्स|स्टोर|दुकान|होटल|कैंटीन|सेंटर|टेलर्स|वर्क्स|भंडार|ज़ेरॉक्स|जेरॉक्स|मार्ट)$/

function extractName(text: string): string | undefined {
  // Kannada: "ನನ್ನ/ನಮ್ಮ ಅಂಗಡಿಯ ಹೆಸರು X"
  const kn = text.match(/(?:ನನ್ನ|ನಮ್ಮ)?\s*ಅಂಗಡಿ(?:ಯ)?\s*ಹೆಸರು\s+([^.,!?\n]+)/)
  if (kn) {
    const name = kn[1].replace(/\s*(?:ಆಗಿದೆ|ಇದೆ|ಎಂದು|ಅಂತ)$/, '').trim()
    if (name && !/\d/.test(name)) return name
  }
  // Hindi: "मेरी/हमारी दुकान का नाम X है"
  const hi = text.match(/(?:मेरी|हमारी)?\s*दुकान\s*का\s*नाम\s+([^.,!?\n]+)/)
  if (hi) {
    const name = hi[1].replace(/\s*(?:है|हैं)$/, '').trim()
    if (name && !/\d/.test(name)) return name
  }

  const m = text.match(
    /\b(?:my (?:shop|store|business|stall|kitchen)(?:'s)?(?: name)? is(?: called)?|(?:shop|store|business) name is|this is|i run|we are called|i own|welcome to)\s+([^.,!?\n]+?)(?=\s+(?:and|we|i|located|near|which|that|in|at)\b|[.,!?\n]|$)/i,
  )
  if (m) {
    const name = m[1].replace(/^(?:called|named)\s+/i, '').trim()
    if (!name || /\d/.test(name) || name.split(/\s+/).length > 6) return undefined
    return titleCase(name)
  }
  // Fallback: an opening phrase that sounds like a shop name, e.g. "Lakshmi Tiffin Centre."
  const first = text.trim().split(/[.,!?\n]/)[0].trim().replace(/\s*(?:है|ಆಗಿದೆ)$/, '')
  if (first && !/\d/.test(first) && first.split(/\s+/).length <= 5) {
    if (SHOP_WORDS_EN.test(first)) return titleCase(first)
    if (SHOP_WORDS_INDIC.test(first)) return first
  }
  return undefined
}

function extractLocation(text: string): string | undefined {
  // Kannada postpositions: "<place> ಹತ್ತಿರ / ಬಳಿ / ಎದುರು"
  const kn = text.match(/([^.,!?\n]{2,60}?)\s*(ಹತ್ತಿರ|ಬಳಿ|ಎದುರು|ಪಕ್ಕದಲ್ಲಿ|ಹಿಂದೆ)/)
  if (kn) {
    const place = kn[1].trim().replace(/^(?:and\s+)?(?:ನಾವು ಇರುವುದು|ನಾವು|ನಮ್ಮ ಅಂಗಡಿ|ಅಂಗಡಿ)\s+/, '').trim()
    if (place) return `${place} ${kn[2]}`
  }
  // Hindi: "<place> के पास / के सामने"
  const hi = text.match(/([^.,!?\n]{2,60}?)\s+(के पास|के सामने|के पीछे|के बगल में|के नज़दीक|के नजदीक)/)
  if (hi) {
    const place = hi[1].trim().replace(/^(?:and\s+)?(?:हमारी दुकान|हम|दुकान)\s+/, '').trim()
    if (place) return `${place} ${hi[2]}`
  }
  const m = text.match(
    /\b(?:located|we are|shop is|it is|we're|i am|find us)\s+((?:near|opposite|behind|next to|beside|in|at|on)\s+[^.!?\n]+?)(?=\s+(?:and (?:we|open)|we|open)\b|[.!?\n]|$)/i,
  )
  // Fallback: any "near / opposite / behind …" phrase.
  const loose =
    m ?? text.match(/\b((?:near|opposite|behind|next to|beside)\s+[^.,!?\n]+?)(?=\s+(?:and|we|open)\b|[.,!?\n]|$)/i)
  if (!loose) return undefined
  const loc = loose[1].trim().replace(/,\s*$/, '')
  return loc.charAt(0).toUpperCase() + loc.slice(1)
}

function to24h(hour: number, minute: number, meridiem: string | undefined): string {
  let h = hour
  const mer = meridiem?.toLowerCase().replace(/\./g, '')
  if (mer === 'pm' && h < 12) h += 12
  if (mer === 'am' && h === 12) h = 0
  return `${String(h).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

/** Time-of-day words -> am/pm. */
function meridiemOf(word: string | undefined): 'am' | 'pm' | undefined {
  if (!word) return undefined
  if (/^(?:ಬೆಳಿಗ್ಗೆ|ಬೆಳಗ್ಗೆ|सुबह|सवेरे)$/.test(word)) return 'am'
  if (/^(?:ಮಧ್ಯಾಹ್ನ|ಸಂಜೆ|ರಾತ್ರಿ|दोपहर|शाम|रात)$/.test(word)) return 'pm'
  return undefined
}

const DAY_INDEX: Record<string, number> = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 }
const INDIC_DAYS: [RegExp, number][] = [
  [/ಭಾನುವಾರ|रविवार|इतवार/, 0], [/ಸೋಮವಾರ|सोमवार/, 1], [/ಮಂಗಳವಾರ|मंगलवार/, 2], [/ಬುಧವಾರ|बुधवार/, 3],
  [/ಗುರುವಾರ|गुरुवार|बृहस्पतिवार/, 4], [/ಶುಕ್ರವಾರ|शुक्रवार/, 5], [/ಶನಿವಾರ|शनिवार/, 6],
]

function dayRange(start: number, end: number): number[] {
  const days: number[] = []
  for (let d = start; ; d = (d + 1) % 7) {
    days.push(d)
    if (d === end || days.length > 7) break
  }
  return days
}

function extractDays(text: string): number[] {
  let days = [1, 2, 3, 4, 5, 6]
  if (/\b(every ?day|daily|all days|7 days|seven days)\b/i.test(text) || /ಪ್ರತಿದಿನ|ದಿನಾಲೂ|ಎಲ್ಲಾ ದಿನ|रोज़|रोज|रोजाना|हर दिन|सातों दिन/.test(text)) {
    days = [0, 1, 2, 3, 4, 5, 6]
  }
  const range = text.match(/\b(sun|mon|tue|wed|thu|fri|sat)[a-z]*\s*(?:to|-|till|through)\s*(sun|mon|tue|wed|thu|fri|sat)[a-z]*/i)
  if (range) days = dayRange(DAY_INDEX[range[1].toLowerCase()], DAY_INDEX[range[2].toLowerCase()])
  else {
    // Kannada/Hindi: the first two day names in order, joined by ದಿಂದ / से.
    const found = INDIC_DAYS.map(([p, d]) => ({ d, i: text.search(p) }))
      .filter((x) => x.i >= 0)
      .sort((a, b) => a.i - b.i)
    if (found.length >= 2 && /ದಿಂದ|ಇಂದ|से/.test(text.slice(found[0].i, found[1].i + 1))) {
      days = dayRange(found[0].d, found[1].d)
    }
  }
  const closedEn = text.match(/\b(?:closed on|except|holiday on)\s+(sun|mon|tue|wed|thu|fri|sat)/i)
  if (closedEn) days = days.filter((d) => d !== DAY_INDEX[closedEn[1].toLowerCase()])
  for (const [p, d] of INDIC_DAYS) {
    const closed = new RegExp(`(?:${p.source})\\S*\\s*(?:को\\s*)?(?:ರಜೆ|ಮುಚ್ಚಿ|ಬಂದ್|बंद|छुट्टी)`)
    if (closed.test(text)) days = days.filter((x) => x !== d)
  }
  return days
}

function extractHours(text: string): OpeningSlot | undefined {
  const en = text.match(
    /\b(?:open|timings?|hours?)\b[^.]*?\b(?:from\s+)?(\d{1,2})(?:[:.](\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?\s*(?:to|till|until|-)\s*(\d{1,2})(?:[:.](\d{2}))?\s*(a\.?m\.?|p\.?m\.?)/i,
  )
  if (en) {
    const closeMer = en[6]
    // If the opening meridiem is missing, assume morning unless that would be after closing.
    const openMer = en[3] ?? (Number(en[1]) <= 11 ? 'am' : closeMer)
    return {
      days: extractDays(text),
      open: to24h(Number(en[1]), Number(en[2] ?? 0), openMer),
      close: to24h(Number(en[4]), Number(en[5] ?? 0), closeMer),
    }
  }

  const MER = '(ಬೆಳಿಗ್ಗೆ|ಬೆಳಗ್ಗೆ|ಮಧ್ಯಾಹ್ನ|ಸಂಜೆ|ರಾತ್ರಿ|सुबह|सवेरे|दोपहर|शाम|रात)?'
  const T = String.raw`(\d{1,2})(?:[:.](\d{2}))?`
  // Kannada: "ಬೆಳಿಗ್ಗೆ 9 ಗಂಟೆಯಿಂದ ರಾತ್ರಿ 8 ಗಂಟೆಯವರೆಗೆ" / "9 ರಿಂದ 8 ರವರೆಗೆ"
  const kn = text.match(
    new RegExp(`${MER}\\s*${T}\\s*(?:ಗಂಟೆ)?\\s*(?:ಯಿಂದ|ರಿಂದ|ಇಂದ)\\s*${MER}\\s*${T}\\s*(?:ಗಂಟೆ)?\\s*(?:ಯ\\s?ವರೆಗೆ|ರ\\s?ವರೆಗೆ|ವರೆಗೆ|ರವರೆಗೂ)`),
  )
  // Hindi: "सुबह 9 बजे से शाम 8 बजे तक"
  const hi = text.match(new RegExp(`${MER}\\s*${T}\\s*बजे\\s*से\\s*${MER}\\s*${T}\\s*बजे\\s*तक`))
  const m = kn ?? hi
  if (!m) return undefined
  const [openWord, oh, om, closeWord, ch, cm] = [m[1], Number(m[2]), Number(m[3] ?? 0), m[4], Number(m[5]), Number(m[6] ?? 0)]
  const openMer = meridiemOf(openWord) ?? (oh <= 11 ? 'am' : 'pm')
  let closeMer = meridiemOf(closeWord)
  if (!closeMer) closeMer = ch <= oh || ch <= 11 ? 'pm' : 'am'
  if (closeMer === 'pm' && ch === 12) closeMer = 'am' // "12 ಗಂಟೆ" at noon stays 12:00
  const open = to24h(oh, om, openMer)
  let close = to24h(ch, cm, closeMer)
  if (close <= open) close = to24h(ch, cm, 'pm')
  return { days: extractDays(text), open, close }
}

const CATEGORY_KEYWORDS: Record<CategoryId, RegExp> = {
  'tiffin-food':
    /\b(meal|tiffin|thali|dosa|idli|lunch|dinner|breakfast|food|chapati|rice|tea|coffee|snack|biryani|kitchen|canteen)|ಟಿಫಿನ್|ಊಟ|ದೋಸೆ|ಇಡ್ಲಿ|ಕಾಫಿ|ಚಹಾ|ತಿಂಡಿ|ಹೋಟೆಲ್|ಚಪಾತಿ|टिफिन|खाना|थाली|डोसा|इडली|चाय|कॉफी|नाश्ता|रोटी|होटल/i,
  'stationery-printing':
    /\b(print|xerox|photocopy|notebook|pen|pencil|stationery|binding|scan|chart|graph|record|drafter|calculator)|ಸ್ಟೇಷನರಿ|ಜೆರಾಕ್ಸ್|ಪ್ರಿಂಟ್|ನೋಟ್\u200c?ಬುಕ್|ಪೆನ್|ಪೆನ್ಸಿಲ್|ಬೈಂಡಿಂಗ್|ಪುಸ್ತಕ|स्टेशनरी|ज़ेरॉक्स|जेरॉक्स|प्रिंट|नोटबुक|पेन|पेंसिल|कॉपी|बाइंडिंग|किताब/i,
  tailoring: /\b(tailor|stitch|alteration|hemming|blouse|fitting|zip)|ಟೈಲರ್|ಹೊಲಿಗೆ|ದರ್ಜಿ|ಬ್ಲೌಸ್|दर्जी|टेलर|सिलाई|ब्लाउज/i,
  laundry: /\b(laundry|wash|iron|dry clean|press|fold)|ಲಾಂಡ್ರಿ|ಇಸ್ತ್ರಿ|ಒಗೆ|ಐರನ್|लॉन्ड्री|धुलाई|इस्त्री|प्रेस/i,
  cobbler: /\b(shoe|sole|cobbler|chappal|slipper|polish|heel)|ಶೂ|ಚಪ್ಪಲಿ|ಸೋಲ್|ಪಾಲಿಶ್|ಚಮ್ಮಾರ|जूता|जूते|चप्पल|सोल|पॉलिश|मोची|शू/i,
  electronics:
    /\b(phone|mobile|laptop|screen|battery|charger|repair|electronic|arduino|sensor|solder)|ಮೊಬೈಲ್|ಫೋನ್|ಲ್ಯಾಪ್\u200c?ಟಾಪ್|ರಿಪೇರಿ|ಚಾರ್ಜರ್|मोबाइल|फोन|लैपटॉप|रिपेयर|मरम्मत|चार्जर/i,
  essentials: /\b(grocer|milk|soap|toiletr|detergent|provision|essential|snacks pack|bread)|ಹಾಲು|ದಿನಸಿ|ಸೋಪು|ಬ್ರೆಡ್|दूध|किराना|साबुन|ब्रेड/i,
  other: /\b(key|cycle|bicycle|puncture|rental)|ಸೈಕಲ್|ಕೀ|ಪಂಕ್ಚರ್|साइकिल|चाबी|पंक्चर/i,
}

function guessCategory(text: string): CategoryId | undefined {
  let best: { id: CategoryId; hits: number } | undefined
  for (const c of CATEGORIES) {
    const pattern = new RegExp(CATEGORY_KEYWORDS[c.id].source, 'gi')
    const hits = text.match(pattern)?.length ?? 0
    if (hits > 0 && (!best || hits > best.hits)) best = { id: c.id, hits }
  }
  return best?.id
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

/**
 * Parses a spoken or typed shop description. `lang` is the language the vendor
 * selected; the rules for all three languages run regardless, because vendors
 * often mix English words into Kannada or Hindi speech.
 */
export function parseListingSpeech(input: string, lang: Lang = 'en'): ParsedListing {
  void lang // reserved for language-specific tuning; extraction is script-aware already
  const text = normalizeSpeech(input)

  // Split into clauses on sentence punctuation, commas, semicolons and "and".
  const clauses = text
    .split(/[.;!?\n]+|,\s*|\s+and\s+/i)
    .map((c) => c.trim())
    .filter(Boolean)

  const services: ParsedService[] = []
  const seen = new Set<string>()
  for (const clause of clauses) {
    const service = parseServiceClause(clause)
    if (service && !seen.has(service.name.toLowerCase())) {
      seen.add(service.name.toLowerCase())
      services.push(service)
    }
  }

  return {
    name: extractName(text),
    category: guessCategory(text),
    location: extractLocation(text),
    hours: extractHours(text),
    services,
  }
}

/** Example sentences per language; the first in each is the project's test sentence. */
export const SPEECH_EXAMPLES: Record<Lang, string[]> = {
  en: [
    'My shop is Ravi Stationery. Notebooks cost 40 rupees and pens cost 10 rupees.',
    'This is Lakshmi Tiffin Centre. We serve veg meals for 70 rupees per meal and chapati meal for 80 rupees. We are near the RVCE main gate. Open daily from 11 am to 3 pm.',
    'My shop name is Kumar Shoe Works. Sole pasting is 50 rupees per pair, shoe polish 30 rupees and bag zip repair for 60 rupees. We are opposite the bus stop.',
  ],
  kn: [
    'ನನ್ನ ಅಂಗಡಿಯ ಹೆಸರು ರವಿ ಸ್ಟೇಷನರಿ. ನೋಟ್\u200cಬುಕ್ ನಲವತ್ತು ರೂಪಾಯಿ ಮತ್ತು ಪೆನ್ ಹತ್ತು ರೂಪಾಯಿ.',
    'ನಮ್ಮ ಅಂಗಡಿಯ ಹೆಸರು ಲಕ್ಷ್ಮಿ ಟಿಫಿನ್ ಸೆಂಟರ್. ಇಡ್ಲಿ ವಡೆ ನಲವತ್ತು ರೂಪಾಯಿ, ಊಟ ಎಪ್ಪತ್ತು ರೂಪಾಯಿ. ನಾವು ಆರ್\u200cವಿಸಿಇ ಮುಖ್ಯ ಗೇಟ್ ಹತ್ತಿರ ಇದ್ದೇವೆ. ಪ್ರತಿದಿನ ಬೆಳಿಗ್ಗೆ 7 ರಿಂದ ಮಧ್ಯಾಹ್ನ 3 ರವರೆಗೆ ತೆರೆದಿರುತ್ತದೆ.',
    'ನನ್ನ ಅಂಗಡಿಯ ಹೆಸರು ಕುಮಾರ್ ಶೂ ವರ್ಕ್ಸ್. ಶೂ ಪಾಲಿಶ್ ಮೂವತ್ತು ರೂಪಾಯಿ, ಸೋಲ್ ಹೊಲಿಗೆ ಎಂಬತ್ತು ರೂಪಾಯಿ. ಬಸ್ ನಿಲ್ದಾಣದ ಎದುರು.',
  ],
  hi: [
    'मेरी दुकान का नाम रवि स्टेशनरी है। नोटबुक चालीस रुपये और पेन दस रुपये का है।',
    'हमारी दुकान का नाम लक्ष्मी टिफिन सेंटर है। इडली वड़ा चालीस रुपये, थाली सत्तर रुपये। हम आरवीसीई मेन गेट के पास हैं। रोज़ सुबह 7 बजे से दोपहर 3 बजे तक खुला है।',
    'हमारी दुकान का नाम कुमार शू वर्क्स है। जूता पॉलिश तीस रुपये, सोल सिलाई अस्सी रुपये प्रति जोड़ी। हम बस स्टॉप के सामने हैं।',
  ],
}
