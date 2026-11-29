import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";
import { resources } from "./resources";

// i18next resolves keys under `<language>.<namespace>.<key>`. The default
// namespace is "translation"; wrapping each dictionary is required or every
// lookup returns the raw key (e.g. "nav.home").
const wrappedResources = Object.fromEntries(
  Object.entries(resources).map(([language, dictionary]) => [
    language,
    { translation: dictionary },
  ]),
);

if (!i18n.isInitialized) {
  i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
      resources: wrappedResources,
      fallbackLng: "en",
      supportedLngs: Object.keys(resources),
      nonExplicitSupportedLngs: true,
      detection: {
        order: ["localStorage", "navigator", "htmlTag"],
        caches: ["localStorage"],
        lookupLocalStorage: "flow-language",
      },
      interpolation: { escapeValue: false },
      react: { useSuspense: false },
    });
}

export default i18n;
