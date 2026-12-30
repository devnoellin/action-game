import { readonly, ref } from 'vue';
import enUsMessages from './en-US.json';
import zhTwMessages from './zh-TW.json';

export type AppLocale = 'zh-TW' | 'en-US';
export type TranslationParams = Record<string, string | number>;

type MessageTree = Record<string, unknown>;

const LOCALE_STORAGE_KEY = 'wulin_brawl_locale_v1';
const DEFAULT_LOCALE: AppLocale = 'zh-TW';

const MESSAGES: Record<AppLocale, MessageTree> = {
  'zh-TW': zhTwMessages,
  'en-US': enUsMessages,
};

function isSupportedLocale(candidate: unknown): candidate is AppLocale {
  return candidate === 'zh-TW' || candidate === 'en-US';
}

function readStoredLocale(): AppLocale {
  if (typeof localStorage === 'undefined') {
    return DEFAULT_LOCALE;
  }

  try {
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY);

    return isSupportedLocale(stored) ? stored : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

function persistLocale(nextLocale: AppLocale): void {
  if (typeof localStorage === 'undefined') {
    return;
  }

  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, nextLocale);
  } catch {
    /* 隱私瀏覽或停用儲存時安全略過 */
  }
}

function lookupMessage(tree: MessageTree, key: string): string | null {
  const segments = key.split('.');
  let current: unknown = tree;

  for (const segment of segments) {
    if (!current || typeof current !== 'object' || !(segment in current)) {
      return null;
    }
    current = (current as MessageTree)[segment];
  }

  return typeof current === 'string' ? current : null;
}

function interpolateParams(template: string, params?: TranslationParams): string {
  if (!params) {
    return template;
  }

  return template.replace(/\{(\w+)\}/g, (_match, token: string) => {
    const replacement = params[token];

    return replacement === undefined ? `{${token}}` : String(replacement);
  });
}

function resolveMessage(key: string, locale: AppLocale, params?: TranslationParams): string {
  if (!key) {
    return '';
  }

  const localized = lookupMessage(MESSAGES[locale], key);
  const template = localized ?? lookupMessage(MESSAGES[DEFAULT_LOCALE], key) ?? key;

  return interpolateParams(template, params);
}

const localeRef = ref<AppLocale>(readStoredLocale());

export function syncDocumentLocale(targetLocale: AppLocale = localeRef.value): void {
  if (typeof document === 'undefined') {
    return;
  }

  document.documentElement.lang = targetLocale === 'zh-TW' ? 'zh-Hant' : 'en';
  document.title = resolveMessage('meta.documentTitle', targetLocale);
}

syncDocumentLocale(localeRef.value);

export function getLocale(): AppLocale {
  return localeRef.value;
}

export function setLocale(nextLocale: AppLocale): void {
  if (!isSupportedLocale(nextLocale)) {
    return;
  }

  localeRef.value = nextLocale;
  persistLocale(nextLocale);
  syncDocumentLocale(nextLocale);
}

export function toggleLocale(): void {
  const nextLocale: AppLocale = localeRef.value === 'zh-TW' ? 'en-US' : 'zh-TW';

  setLocale(nextLocale);
}

export function t(key: string, params?: TranslationParams): string {
  return resolveMessage(key, localeRef.value, params);
}

export function useI18n() {
  return {
    locale: readonly(localeRef),
    t,
    setLocale,
    toggleLocale,
  };
}
