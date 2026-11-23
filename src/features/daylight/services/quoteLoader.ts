import type { LocalizedQuote } from '../types/daylight.types';

export const FALLBACK_QUOTE: LocalizedQuote = {
  id: 'fallback-1',
  category: 'mindfulness',
  author: 'Daylight',
  text: {
    vi: 'Hít thở thật sâu, từng bước nhỏ hôm nay sẽ tạo nên điều lớn lao.',
    en: 'Take a deep breath — small steady steps today build something lasting.',
  },
};

type QuoteDataModule = typeof import('./quoteData');

let catalogPromise: Promise<readonly LocalizedQuote[]> | null = null;
let moduleLoader: () => Promise<QuoteDataModule> = () => import('./quoteData');

/**
 * Deterministic daily quote index calculation matching quoteData.getDailyQuoteIndex,
 * kept out of quoteData.ts so callers can compute indices without eagerly importing QUOTES_DATA.
 */
export function computeDailyQuoteIndex(
  totalQuotes: number,
  categoryKey: string = 'all',
  date: Date = new Date(),
): number {
  if (totalQuotes <= 0) return 0;
  const startOfYear = new Date(date.getFullYear(), 0, 1);
  const dayOfYear = Math.floor((date.getTime() - startOfYear.getTime()) / 86400000);

  let salt = 0;
  for (let i = 0; i < categoryKey.length; i++) {
    salt = (salt * 31 + categoryKey.charCodeAt(i)) >>> 0;
  }

  const seed = (dayOfYear * 7919 + date.getFullYear() * 101 + salt) >>> 0;
  return seed % totalQuotes;
}

export function loadQuotesCatalog(): Promise<readonly LocalizedQuote[]> {
  if (!catalogPromise) {
    catalogPromise = moduleLoader()
      .then((mod) => (mod.QUOTES_DATA && mod.QUOTES_DATA.length > 0 ? mod.QUOTES_DATA : [FALLBACK_QUOTE]))
      .catch(() => [FALLBACK_QUOTE]);
  }
  return catalogPromise;
}

export async function loadDailyQuote(
  date: Date = new Date(),
  categoryKey: string = 'all',
): Promise<LocalizedQuote> {
  const quotes = await loadQuotesCatalog();
  if (quotes.length === 0) return FALLBACK_QUOTE;
  const index = computeDailyQuoteIndex(quotes.length, categoryKey, date);
  return quotes[index] ?? FALLBACK_QUOTE;
}

/**
 * Test-only helper to reset the memoized promise or inject a mock module loader.
 */
export function __resetQuoteLoaderForTest(customLoader?: () => Promise<QuoteDataModule>): void {
  catalogPromise = null;
  moduleLoader = customLoader ?? (() => import('./quoteData'));
}
