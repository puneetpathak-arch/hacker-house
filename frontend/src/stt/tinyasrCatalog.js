export const TINYASR_BASE_URL = 'https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models';
export const SILERO_VAD_URL = `${TINYASR_BASE_URL}/silero_vad.onnx.gz`;

// Languages with dedicated Qdrant collections in MSMARCO-XI (+ English)
export const DEDICATED_RAG_LANGS = new Set([
  'hi', 'ta', 'bn', 'mr', 'ur', 'gu', 'pa', 'or', 'as', 'te', 'kn', 'ml', 'en'
]);

export const LANGUAGE_LABELS = {
  af: 'Afrikaans',
  am: 'Amharic (አማርኛ)',
  ar: 'Arabic (العربية)',
  as: 'Assamese (অসমীয়া)',
  az: 'Azerbaijani (Azərbaycan)',
  ba: 'Bashkir (Башҡортса)',
  be: 'Belarusian (Беларуская)',
  bg: 'Bulgarian (Български)',
  bn: 'Bengali (বাংলা)',
  bs: 'Bosnian (Bosanski)',
  cs: 'Czech (Čeština)',
  da: 'Danish (Dansk)',
  de: 'German (Deutsch)',
  el: 'Greek (Ελληνικά)',
  en: 'English',
  es: 'Spanish (Español)',
  et: 'Estonian (Eesti)',
  fa: 'Persian (فارسی)',
  fi: 'Finnish (Suomi)',
  fr: 'French (Français)',
  gu: 'Gujarati (ગુજરાતી)',
  he: 'Hebrew (עברית)',
  hi: 'Hindi (हिन्दी)',
  hr: 'Croatian (Hrvatski)',
  hu: 'Hungarian (Magyar)',
  hy: 'Armenian (Հայերեն)',
  id: 'Indonesian (Bahasa Indonesia)',
  is: 'Icelandic (Íslenska)',
  it: 'Italian (Italiano)',
  ja: 'Japanese (日本語)',
  ka: 'Georgian (ქართული)',
  kk: 'Kazakh (Қазақша)',
  km: 'Khmer (ខ្មែរ)',
  kn: 'Kannada (ಕನ್ನಡ)',
  ko: 'Korean (한국어)',
  ku: 'Kurdish (Kurdî)',
  ky: 'Kyrgyz (Кыргызча)',
  lo: 'Lao (ລາວ)',
  lt: 'Lithuanian (Lietuvių)',
  lv: 'Latvian (Latviešu)',
  mk: 'Macedonian (Македонски)',
  ml: 'Malayalam (മലയാളം)',
  mn: 'Mongolian (Монгол)',
  mr: 'Marathi (मराठी)',
  ms: 'Malay (Bahasa Melayu)',
  my: 'Burmese (မြန်မာ)',
  nl: 'Dutch (Nederlands)',
  no: 'Norwegian (Norsk)',
  or: 'Odia (ଓଡ଼ିଆ)',
  pa: 'Punjabi (ਪੰਜਾਬੀ)',
  pl: 'Polish (Polski)',
  pt: 'Portuguese (Português)',
  ro: 'Romanian (Română)',
  ru: 'Russian (Русский)',
  si: 'Sinhala (සිංහල)',
  sk: 'Slovak (Slovenčina)',
  sl: 'Slovenian (Slovenščina)',
  sq: 'Albanian (Shqip)',
  sr: 'Serbian (Српски)',
  sv: 'Swedish (Svenska)',
  ta: 'Tamil (தமிழ்)',
  te: 'Telugu (తెలుగు)',
  tg: 'Tajik (Тоҷикӣ)',
  th: 'Thai (ไทย)',
  tk: 'Turkmen (Türkmençe)',
  tr: 'Turkish (Türkçe)',
  tt: 'Tatar (Татарча)',
  uk: 'Ukrainian (Українська)',
  ur: 'Urdu (اردو)',
  uz: 'Uzbek (Oʻzbekcha)',
  vi: 'Vietnamese (Tiếng Việt)',
  yue: 'Cantonese (廣東話)',
  zh: 'Chinese (中文)',
};

// All 38 TinyASR packs from TelegramMessenger/TinyASR models.json
export const TINYASR_PACKS = [
  { file: 'hi-mr-ur.tzf.gz', mb: 30.4, group: 'Indic', languages: ['hi', 'hi-Deva', 'mr', 'mr-Deva', 'ur'] },
  { file: 'bn.tzf.gz', mb: 34.2, group: 'Indic', languages: ['bn'] },
  { file: 'ta-te-kn-ml.tzf.gz', mb: 37.0, group: 'Indic', languages: ['ta', 'te', 'kn', 'ml'] },
  { file: 'gu-bn-pa-si-or-as.tzf.gz', mb: 36.5, group: 'Indic', languages: ['gu', 'pa', 'si', 'or', 'as'] },
  { file: 'en.tzf.gz', mb: 35.4, group: 'Global', languages: ['en-US', 'en-CA', 'en-GB', 'en-AU'] },
  { file: 'en-ru-uk.tzf.gz', mb: 31.9, group: 'European', languages: ['en', 'ru', 'uk'] },
  { file: 'en-es-it-pt.tzf.gz', mb: 30.7, group: 'European', languages: ['es', 'it', 'pt'] },
  { file: 'fr-de.tzf.gz', mb: 30.8, group: 'European', languages: ['fr', 'de'] },
  { file: 'pl-cs-sk.tzf.gz', mb: 30.3, group: 'European', languages: ['pl', 'cs', 'sk'] },
  { file: 'nl-sv-no-da-is-af.tzf.gz', mb: 36.5, group: 'European', languages: ['nl', 'sv', 'no-Bokmål', 'no-Nynorsk', 'da', 'is', 'af'] },
  { file: 'ro-sq.tzf.gz', mb: 35.1, group: 'European', languages: ['ro', 'sq'] },
  { file: 'hu-fi-et.tzf.gz', mb: 36.0, group: 'European', languages: ['hu', 'fi', 'et'] },
  { file: 'el.tzf.gz', mb: 34.2, group: 'European', languages: ['el'] },
  { file: 'bg-sr-hr-bs-sl-mk.tzf.gz', mb: 35.1, group: 'European', languages: ['bg', 'sr', 'sr-Latn', 'hr', 'bs', 'sl', 'mk'] },
  { file: 'be.tzf.gz', mb: 35.1, group: 'European', languages: ['be'] },
  { file: 'lt-lv.tzf.gz', mb: 35.1, group: 'European', languages: ['lt', 'lv'] },
  { file: 'zh.tzf.gz', mb: 35.5, group: 'East & SE Asia', languages: ['zh-Hans', 'zh-Hant'] },
  { file: 'ja.tzf.gz', mb: 37.0, group: 'East & SE Asia', languages: ['ja', 'ja-Hira', 'ja-Kana'] },
  { file: 'yue.tzf.gz', mb: 37.9, group: 'East & SE Asia', languages: ['yue'] },
  { file: 'ko.tzf.gz', mb: 36.0, group: 'East & SE Asia', languages: ['ko'] },
  { file: 'id-ms.tzf.gz', mb: 29.9, group: 'East & SE Asia', languages: ['id', 'ms'] },
  { file: 'vi.tzf.gz', mb: 35.1, group: 'East & SE Asia', languages: ['vi'] },
  { file: 'th-lo.tzf.gz', mb: 35.1, group: 'East & SE Asia', languages: ['th', 'lo'] },
  { file: 'my.tzf.gz', mb: 34.2, group: 'East & SE Asia', languages: ['my'] },
  { file: 'en-km.tzf.gz', mb: 28.7, group: 'East & SE Asia', languages: ['km'] },
  { file: 'ar.tzf.gz', mb: 29.8, group: 'Middle East & Africa', languages: ['ar', 'ar-EG', 'ar-Levantine', 'ar-Gulf', 'ar-IQ', 'ar-MA', 'ar-DZ', 'ar-TN', 'ar-LY', 'ar-SD', 'ar-YE', 'ar-MR'] },
  { file: 'fa.tzf.gz', mb: 34.2, group: 'Middle East & Africa', languages: ['fa'] },
  { file: 'am.tzf.gz', mb: 35.0, group: 'Middle East & Africa', languages: ['am'] },
  { file: 'ku.tzf.gz', mb: 35.1, group: 'Middle East & Africa', languages: ['ku-Kurmanji', 'ku-Sorani'] },
  { file: 'he.tzf.gz', mb: 36.0, group: 'Middle East & Africa', languages: ['he'] },
  { file: 'tr-az.tzf.gz', mb: 29.9, group: 'Central Asia & Caucasus', languages: ['tr', 'az'] },
  { file: 'uz.tzf.gz', mb: 32.6, group: 'Central Asia & Caucasus', languages: ['uz-Latn', 'uz-Latin-Russian', 'uz-Cyrl'] },
  { file: 'kk-ky.tzf.gz', mb: 36.0, group: 'Central Asia & Caucasus', languages: ['kk', 'ky'] },
  { file: 'tg.tzf.gz', mb: 35.0, group: 'Central Asia & Caucasus', languages: ['tg'] },
  { file: 'tk.tzf.gz', mb: 35.1, group: 'Central Asia & Caucasus', languages: ['tk'] },
  { file: 'mn.tzf.gz', mb: 35.0, group: 'Central Asia & Caucasus', languages: ['mn'] },
  { file: 'tt-ba.tzf.gz', mb: 36.0, group: 'Central Asia & Caucasus', languages: ['tt', 'ba'] },
  { file: 'ka-hy.tzf.gz', mb: 35.1, group: 'Central Asia & Caucasus', languages: ['ka', 'hy'] },
];

export function getBaseLang(code) {
  return String(code || 'hi').replace('_', '-').split('-')[0].toLowerCase();
}

export function getLanguageDisplayLabel(code) {
  const raw = String(code || 'hi');
  const base = getBaseLang(raw);
  const baseLabel = LANGUAGE_LABELS[base] || base.toUpperCase();
  const suffix = raw.replace('_', '-').split('-').slice(1).join(' ');
  return suffix ? `${baseLabel} (${suffix})` : baseLabel;
}

export function findPackForLanguage(langCode) {
  const target = String(langCode || 'hi').toLowerCase();
  const exact = TINYASR_PACKS.find((p) =>
    p.languages.some((l) => l.toLowerCase() === target)
  );
  if (exact) return exact;

  const base = getBaseLang(target);
  return (
    TINYASR_PACKS.find((p) =>
      p.languages.some((l) => getBaseLang(l) === base)
    ) || TINYASR_PACKS[0]
  );
}

// Build flat dropdown options grouped cleanly with Indic languages first
export const LANGUAGE_OPTIONS = TINYASR_PACKS.flatMap((pack) =>
  pack.languages.map((code) => ({
    code,
    base: getBaseLang(code),
    label: getLanguageDisplayLabel(code),
    packFile: pack.file,
    packMb: pack.mb,
    group: pack.group,
    hasDedicatedRag: DEDICATED_RAG_LANGS.has(getBaseLang(code)),
  }))
);
