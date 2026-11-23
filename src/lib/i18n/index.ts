import { vi, type ViDictionary } from './dictionaries/vi';
import { en } from './dictionaries/en';

export type SupportedLanguage = 'vi' | 'en';

export type DictionaryShape<T> = {
  readonly [K in keyof T]: T[K] extends string ? string : DictionaryShape<T[K]>;
};

type DotPaths<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string
    ? `${Prefix}${K}`
    : DotPaths<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

export type I18nKey = DotPaths<ViDictionary>;
export type I18nParams = Record<string, string | number>;

export const dictionaries: Record<SupportedLanguage, DictionaryShape<ViDictionary>> = {
  vi,
  en,
};

function lookupKey(
  dict: DictionaryShape<ViDictionary>,
  key: I18nKey
): string {
  const parts = key.split('.');
  let current: unknown = dict;
  for (const part of parts) {
    if (typeof current === 'object' && current !== null && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return key;
    }
  }
  return typeof current === 'string' ? current : key;
}

export function translate(
  lang: SupportedLanguage,
  key: I18nKey,
  params?: I18nParams
): string {
  const template = lookupKey(dictionaries[lang] ?? dictionaries.vi, key);
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, token: string) => {
    if (Object.prototype.hasOwnProperty.call(params, token)) {
      return String(params[token]);
    }
    return match;
  });
}
