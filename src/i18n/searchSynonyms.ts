/**
 * Cross-language search vocabulary. Vendor listings are mostly written in
 * English, so a Kannada or Hindi search word is mapped to the English word a
 * listing would use ("ಜೆರಾಕ್ಸ್" → "xerox", "टिफिन" → "tiffin").
 * Words that aren't in the list are searched as typed, so listings written in
 * Kannada or Hindi are still found directly.
 */
const SYNONYMS: Record<string, string> = {
  // Printing & stationery
  'ಜೆರಾಕ್ಸ್': 'xerox', 'ಝೆರಾಕ್ಸ್': 'xerox', 'जेरॉक्स': 'xerox', 'ज़ेरॉक्स': 'xerox', 'जेरोक्स': 'xerox',
  'ಪ್ರಿಂಟ್': 'print', 'ಪ್ರಿಂಟಿಂಗ್': 'print', 'ಮುದ್ರಣ': 'print', 'प्रिंट': 'print', 'प्रिंटिंग': 'print', 'छपाई': 'print',
  'ಫೋಟೋಕಾಪಿ': 'photocopy', 'फोटोकॉपी': 'photocopy', 'फ़ोटोकॉपी': 'photocopy',
  'ನೋಟ್‌ಬುಕ್': 'notebook', 'ನೋಟ್ಬುಕ್': 'notebook', 'ನೋಟ್ ಬುಕ್': 'notebook', 'नोटबुक': 'notebook', 'कॉपी': 'notebook',
  'ಸ್ಟೇಷನರಿ': 'stationery', 'स्टेशनरी': 'stationery',
  'ಬೈಂಡಿಂಗ್': 'binding', 'बाइंडिंग': 'binding',
  'ರೆಕಾರ್ಡ್': 'record', 'रिकॉर्ड': 'record',
  // Food
  'ಟಿಫಿನ್': 'tiffin', 'टिफिन': 'tiffin', 'टिफ़िन': 'tiffin',
  'ಊಟ': 'meal', 'खाना': 'meal', 'भोजन': 'meal', 'थाली': 'thali', 'ಥಾಲಿ': 'thali',
  'ದೋಸೆ': 'dosa', 'डोसा': 'dosa', 'ಇಡ್ಲಿ': 'idli', 'इडली': 'idli',
  'ಕಾಫಿ': 'coffee', 'कॉफी': 'coffee', 'ಚಹಾ': 'chai', 'ಟೀ': 'chai', 'चाय': 'chai',
  // Tailoring, laundry, shoes
  'ಟೈಲರ್': 'tailor', 'ದರ್ಜಿ': 'tailor', 'दर्जी': 'tailor', 'टेलर': 'tailor',
  'ಹೊಲಿಗೆ': 'stitch', 'सिलाई': 'stitch',
  'ಲಾಂಡ್ರಿ': 'laundry', 'लॉन्ड्री': 'laundry', 'धुलाई': 'wash', 'ಒಗೆಯುವುದು': 'wash',
  'ಇಸ್ತ್ರಿ': 'ironing', 'इस्त्री': 'ironing', 'प्रेस': 'ironing', 'ಐರನ್': 'ironing',
  'ಶೂ': 'shoe', 'ಚಪ್ಪಲಿ': 'shoe', 'जूता': 'shoe', 'जूते': 'shoe', 'चप्पल': 'shoe', 'मोची': 'cobbler', 'ಚಮ್ಮಾರ': 'cobbler',
  // Electronics & other
  'ಮೊಬೈಲ್': 'mobile', 'मोबाइल': 'mobile', 'ಫೋನ್': 'phone', 'फोन': 'phone', 'फ़ोन': 'phone',
  'ಲ್ಯಾಪ್‌ಟಾಪ್': 'laptop', 'ಲ್ಯಾಪ್ಟಾಪ್': 'laptop', 'लैपटॉप': 'laptop',
  'ರಿಪೇರಿ': 'repair', 'रिपेयर': 'repair', 'मरम्मत': 'repair',
  'ಸೈಕಲ್': 'cycle', 'साइकिल': 'cycle', 'ಕೀ': 'key', 'ಬೀಗ': 'key', 'चाबी': 'key',
  'ಹಾಲು': 'milk', 'दूध': 'milk', 'ದಿನಸಿ': 'grocer', 'किराना': 'grocer',
}

const KEYS = Object.keys(SYNONYMS).sort((a, b) => b.length - a.length)

/** Replaces known Kannada/Hindi search words with their English equivalents. */
export function expandSynonyms(query: string): string {
  let out = query.normalize('NFC')
  for (const word of KEYS) {
    if (out.includes(word)) out = out.split(word).join(` ${SYNONYMS[word]} `)
  }
  return out
}
