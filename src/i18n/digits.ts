/**
 * Converts Kannada (೦–೯) and Devanagari (०–९) digits to Latin digits, so
 * prices typed on Indic keyboards or returned by speech recognition parse
 * correctly. Other characters are left unchanged.
 */
export function toLatinDigits(text: string): string {
  return text.replace(/[೦-೯०-९]/g, (ch) => {
    const code = ch.charCodeAt(0)
    return String(code >= 0x0ce6 && code <= 0x0cef ? code - 0x0ce6 : code - 0x0966)
  })
}
