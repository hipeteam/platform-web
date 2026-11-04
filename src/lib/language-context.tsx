import { createContext, useContext, useState, useEffect, useMemo, useCallback, ReactNode } from 'react';

export type Language = 'vi' | 'en';

interface LanguageContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: (viText: string, enText: string) => string;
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

  // Helper function for inline translation
  const t = useCallback((viText: string, enText: string) => (lang === 'vi' ? viText : enText), [lang]);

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

  const value = useMemo(() => ({ lang, setLang, toggleLang, t }), [lang, setLang, toggleLang, t]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}
