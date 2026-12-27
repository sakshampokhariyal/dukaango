import type { TranslationKey } from '../en'

/**
 * Texts that read differently once Supabase is connected: the originals say that
 * data is fictional or stays in this browser, which is only true in demo mode.
 */
type LiveTexts = Partial<Record<TranslationKey, string>>

const en: LiveTexts = {
  'footer.disclaimer': 'Prototype. Listings marked “Demo” are fictional samples and do not represent real businesses.',
  'home.demoBody': 'listings marked “Demo” are fictional samples created for our Design Thinking Lab project.',
  'land.demoNote': 'Prototype: listings marked “Demo” are fictional samples.',
  'land.vendor.f3': 'Get Quick Orders on your WhatsApp',
  'login.student.pick': 'Use your student account.',
  'login.vendor.pick': 'Use your vendor account.',
  'login.admin.pick': 'Use your admin account.',
  'dir.emptyNoListings': 'There are no live listings yet.',
  'details.notFoundBody': 'This listing may have been removed or unpublished, or the link might be incorrect.',
  'edit.notFoundBody': 'This listing may have been deleted.',
  'edit.notice1': 'Fields marked',
  'admin.stats.note': 'Counted from the shops and Quick Orders in the database.',
  'admin.stat.enquiries': 'Quick Orders started',
  'admin.act.title': 'Your recent activity',
  'admin.act.body': 'Changes you made from this browser, newest first. Other people’s changes are not recorded here yet.',
  'admin.act.clearBody': 'Removes the activity recorded in this browser. Listings are not changed.',
  'admin.delete.body': 'The listing is removed for students and the vendor. This can’t be undone.',
  'admin.cat.body': 'Shops per category. Hiding a category is not available yet with the live database.',
  'ashop.photoHint': 'Or upload one from your device. It is resized before it is saved. Without a photo, the category illustration is shown.',
}

const kn: LiveTexts = {
  'footer.disclaimer': 'ಮಾದರಿ ಆವೃತ್ತಿ. “ಡೆಮೊ” ಎಂದು ಗುರುತಿಸಿದ ಪಟ್ಟಿಗಳು ಕಾಲ್ಪನಿಕ, ನಿಜವಾದ ವ್ಯಾಪಾರಗಳಲ್ಲ.',
  'home.demoBody': '“ಡೆಮೊ” ಎಂದು ಗುರುತಿಸಿದ ಪಟ್ಟಿಗಳು ನಮ್ಮ ಡಿಸೈನ್ ಥಿಂಕಿಂಗ್ ಲ್ಯಾಬ್ ಯೋಜನೆಗಾಗಿ ಮಾಡಿದ ಕಾಲ್ಪನಿಕ ಮಾದರಿಗಳು.',
  'land.demoNote': 'ಮಾದರಿ ಆವೃತ್ತಿ: “ಡೆಮೊ” ಎಂದು ಗುರುತಿಸಿದ ಪಟ್ಟಿಗಳು ಕಾಲ್ಪನಿಕ ಮಾದರಿಗಳು.',
  'land.vendor.f3': 'ಕ್ವಿಕ್ ಆರ್ಡರ್‌ಗಳನ್ನು ನಿಮ್ಮ ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ಪಡೆಯಿರಿ',
  'login.student.pick': 'ನಿಮ್ಮ ವಿದ್ಯಾರ್ಥಿ ಖಾತೆ ಬಳಸಿ.',
  'login.vendor.pick': 'ನಿಮ್ಮ ಮಾರಾಟಗಾರರ ಖಾತೆ ಬಳಸಿ.',
  'login.admin.pick': 'ನಿಮ್ಮ ಅಡ್ಮಿನ್ ಖಾತೆ ಬಳಸಿ.',
  'dir.emptyNoListings': 'ಇನ್ನೂ ಯಾವುದೇ ಲೈವ್ ಪಟ್ಟಿಗಳಿಲ್ಲ.',
  'details.notFoundBody': 'ಈ ಪಟ್ಟಿಯನ್ನು ತೆಗೆದುಹಾಕಿರಬಹುದು, ಅಥವಾ ಲಿಂಕ್ ತಪ್ಪಾಗಿರಬಹುದು.',
  'edit.notFoundBody': 'ಈ ಪಟ್ಟಿಯನ್ನು ಅಳಿಸಿರಬಹುದು.',
  'edit.notice1': 'ಈ ಗುರುತಿರುವ ಜಾಗಗಳು',
  'admin.stats.note': 'ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿರುವ ಅಂಗಡಿಗಳು ಮತ್ತು ಕ್ವಿಕ್ ಆರ್ಡರ್‌ಗಳಿಂದ ಎಣಿಸಲಾಗಿದೆ.',
  'admin.stat.enquiries': 'ಆರಂಭಿಸಿದ ಕ್ವಿಕ್ ಆರ್ಡರ್‌ಗಳು',
  'admin.act.title': 'ನಿಮ್ಮ ಇತ್ತೀಚಿನ ಚಟುವಟಿಕೆ',
  'admin.act.body': 'ಈ ಬ್ರೌಸರ್‌ನಿಂದ ನೀವು ಮಾಡಿದ ಬದಲಾವಣೆಗಳು, ಹೊಸದು ಮೊದಲು. ಇತರರ ಬದಲಾವಣೆಗಳು ಇಲ್ಲಿ ಇನ್ನೂ ದಾಖಲಾಗುವುದಿಲ್ಲ.',
  'admin.act.clearBody': 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ದಾಖಲಾದ ಚಟುವಟಿಕೆಯನ್ನು ಅಳಿಸುತ್ತದೆ. ಪಟ್ಟಿಗಳು ಬದಲಾಗುವುದಿಲ್ಲ.',
  'admin.delete.body': 'ವಿದ್ಯಾರ್ಥಿಗಳು ಮತ್ತು ಮಾರಾಟಗಾರರಿಗೆ ಈ ಪಟ್ಟಿ ಕಾಣುವುದಿಲ್ಲ. ಇದನ್ನು ಹಿಂದಿರುಗಿಸಲಾಗದು.',
  'admin.cat.body': 'ಪ್ರತಿ ವರ್ಗದ ಅಂಗಡಿಗಳು. ಲೈವ್ ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿ ವರ್ಗವನ್ನು ಮರೆಮಾಡುವ ಸೌಲಭ್ಯ ಇನ್ನೂ ಇಲ್ಲ.',
  'ashop.photoHint': 'ಅಥವಾ ನಿಮ್ಮ ಸಾಧನದಿಂದ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ. ಉಳಿಸುವ ಮೊದಲು ಗಾತ್ರ ಕಡಿಮೆ ಮಾಡಲಾಗುತ್ತದೆ. ಫೋಟೋ ಇಲ್ಲದಿದ್ದರೆ ವರ್ಗದ ಚಿತ್ರ ಕಾಣುತ್ತದೆ.',
}

const hi: LiveTexts = {
  'footer.disclaimer': 'प्रोटोटाइप। “डेमो” लिखी लिस्टिंग काल्पनिक नमूने हैं, असली दुकानें नहीं।',
  'home.demoBody': '“डेमो” लिखी लिस्टिंग हमारे डिज़ाइन थिंकिंग लैब प्रोजेक्ट के लिए बने काल्पनिक नमूने हैं।',
  'land.demoNote': 'प्रोटोटाइप: “डेमो” लिखी लिस्टिंग काल्पनिक नमूने हैं।',
  'land.vendor.f3': 'क्विक ऑर्डर अपने व्हाट्सऐप पर पाएँ',
  'login.student.pick': 'अपने छात्र खाते से साइन इन करें।',
  'login.vendor.pick': 'अपने दुकानदार खाते से साइन इन करें।',
  'login.admin.pick': 'अपने एडमिन खाते से साइन इन करें।',
  'dir.emptyNoListings': 'अभी कोई लाइव लिस्टिंग नहीं है।',
  'details.notFoundBody': 'हो सकता है यह लिस्टिंग हटा दी गई हो या लिंक गलत हो।',
  'edit.notFoundBody': 'हो सकता है यह लिस्टिंग हटा दी गई हो।',
  'edit.notice1': 'इस निशान वाली जगहें',
  'admin.stats.note': 'डेटाबेस की दुकानों और क्विक ऑर्डर से गिना गया।',
  'admin.stat.enquiries': 'शुरू किए गए क्विक ऑर्डर',
  'admin.act.title': 'आपकी हाल की गतिविधि',
  'admin.act.body': 'इस ब्राउज़र से आपके किए बदलाव, नए पहले। दूसरों के बदलाव अभी यहाँ दर्ज नहीं होते।',
  'admin.act.clearBody': 'इस ब्राउज़र में दर्ज गतिविधि हटाता है। लिस्टिंग नहीं बदलतीं।',
  'admin.delete.body': 'लिस्टिंग छात्रों और दुकानदार दोनों के लिए हट जाएगी। इसे वापस नहीं लाया जा सकता।',
  'admin.cat.body': 'हर श्रेणी की दुकानें। लाइव डेटाबेस के साथ श्रेणी छिपाने की सुविधा अभी नहीं है।',
  'ashop.photoHint': 'या अपने डिवाइस से अपलोड करें। सेव करने से पहले इसे छोटा किया जाता है। फ़ोटो न हो तो श्रेणी का चित्र दिखता है।',
}

export const LIVE_TEXTS = { en, kn, hi }
