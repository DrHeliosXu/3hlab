const DEFAULT_LANG = "en";
const SUPPORTED_LANGS = ["zh", "en", "fr", "de"];
const CACHE = new Map();

function getByPath(object, path) {
  return path.split(".").reduce((acc, key) => (acc ? acc[key] : undefined), object);
}

export function getSupportedLanguages() {
  return [...SUPPORTED_LANGS];
}

export function resolveInitialLanguage() {
  const saved = window.localStorage.getItem("hx-lab-lang");
  if (saved && SUPPORTED_LANGS.includes(saved)) return saved;
  return DEFAULT_LANG;
}

export async function loadLocale(lang) {
  const safeLang = SUPPORTED_LANGS.includes(lang) ? lang : DEFAULT_LANG;
  if (CACHE.has(safeLang)) return CACHE.get(safeLang);
  const response = await fetch(`/locales/${safeLang}.json`);
  const json = await response.json();
  CACHE.set(safeLang, json);
  return json;
}

export function setLanguage(lang) {
  const safeLang = SUPPORTED_LANGS.includes(lang) ? lang : DEFAULT_LANG;
  window.localStorage.setItem("hx-lab-lang", safeLang);
  document.documentElement.lang = safeLang;
  return safeLang;
}

export function translate(locale, path, fallback = "") {
  const value = getByPath(locale, path);
  return value ?? fallback;
}

export function applyLocaleToDom(locale) {
  document.querySelectorAll("[data-i18n]").forEach((node) => {
    const key = node.getAttribute("data-i18n");
    const value = translate(locale, key, "");
    node.textContent = value;
  });
}
