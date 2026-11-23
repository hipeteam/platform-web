import { createContext, useContext, useState, useEffect, useMemo, useCallback, ReactNode } from 'react';
import { translate, type I18nKey, type I18nParams } from './i18n';

export type Language = 'vi' | 'en';

interface LanguageContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: (viText: string, enText: string) => string;
  tr: (key: I18nKey, params?: I18nParams) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProviderWrapper');
  }
  return context;
}

interface LanguageProviderWrapperProps {
  children: ReactNode;
}

export function LanguageProviderWrapper({ children }: LanguageProviderWrapperProps) {
  const [lang, setLangState] = useState<Language>(() => {
    const saved = localStorage.getItem('daylight-lang') || localStorage.getItem('app-lang');
    if (saved === 'vi' || saved === 'en') return saved;
    return 'vi';
  });

  const setLang = useCallback((newLang: Language) => {
    setLangState(newLang);
    localStorage.setItem('daylight-lang', newLang);
    localStorage.setItem('app-lang', newLang);
    window.dispatchEvent(new CustomEvent('devnexus-lang-changed', { detail: newLang }));
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'vi' ? 'en' : 'vi');
  }, [lang, setLang]);

  // Helper function for inline translation (kept for backward compatibility)
  const t = useCallback((viText: string, enText: string) => (lang === 'vi' ? viText : enText), [lang]);

  // Type-safe dictionary translation helper
  const tr = useCallback((key: I18nKey, params?: I18nParams) => translate(lang, key, params), [lang]);

  // Sync across tabs
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if ((e.key === 'daylight-lang' || e.key === 'app-lang') && e.newValue) {
        if (e.newValue === 'vi' || e.newValue === 'en') {
          setLangState(e.newValue);
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const value = useMemo(() => ({ lang, setLang, toggleLang, t, tr }), [lang, setLang, toggleLang, t, tr]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}
