export const languageOptions = [
  { code: "hi-IN", name: "हिन्दी" },
  { code: "bn-IN", name: "বাংলা" },
  { code: "ta-IN", name: "தமிழ்" },
  { code: "te-IN", name: "తెలుగు" },
  { code: "mr-IN", name: "मराठी" },
  { code: "gu-IN", name: "ગુજરાતી" },
  { code: "kn-IN", name: "ಕನ್ನಡ" },
  { code: "ml-IN", name: "മലയാളം" },
  { code: "pa-IN", name: "ਪੰਜਾਬੀ" },
  { code: "or-IN", name: "ଓଡ଼ିଆ" },
  { code: "en-IN", name: "English" },
] as const;

export type LanguageCode = (typeof languageOptions)[number]["code"];

export const languages: readonly LanguageCode[] = languageOptions.map(
  (option) => option.code,
);
