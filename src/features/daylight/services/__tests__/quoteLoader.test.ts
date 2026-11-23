import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider, createTheme } from '@mui/material';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

vi.mock('@mui/icons-material', () => {
  const IconStub = () => createElement('span');
  return {
    Shuffle: IconStub,
    ContentCopy: IconStub,
    Check: IconStub,
    FavoriteBorder: IconStub,
    Favorite: IconStub,
  };
});

import { QUOTES_DATA, getDailyQuoteIndex } from '../quoteData';
import {
  FALLBACK_QUOTE,
  loadDailyQuote,
  loadQuotesCatalog,
  __resetQuoteLoaderForTest,
} from '../quoteLoader';
import { DaylightQuoteCard } from '../../components/DaylightQuoteCard';

describe('quoteLoader', () => {
  beforeEach(() => {
    __resetQuoteLoaderForTest();
  });

  afterEach(() => {
    vi.useRealTimers();
    __resetQuoteLoaderForTest();
  });

  it('dynamically loads QUOTES_DATA with non-empty localized vi/en fields', async () => {
    const catalog = await loadQuotesCatalog();
    expect(catalog.length).toBeGreaterThanOrEqual(100);
    expect(catalog.length).toBe(QUOTES_DATA.length);
    expect(catalog[0].text.vi.trim().length).toBeGreaterThan(0);
    expect(catalog[0].text.en.trim().length).toBeGreaterThan(0);
  });

  it('loadDailyQuote returns the exact quote matching QUOTES_DATA[getDailyQuoteIndex(date)]', async () => {
    const targetDate = new Date('2026-11-23T00:00:00Z');
    vi.useFakeTimers();
    vi.setSystemTime(targetDate);

    const expectedIndex = getDailyQuoteIndex(QUOTES_DATA.length, 'all');
    const quote = await loadDailyQuote(targetDate);

    expect(quote).toEqual(QUOTES_DATA[expectedIndex]);
  });

  it('memoizes the in-flight and resolved promise across repeated loadQuotesCatalog calls', async () => {
    const loaderSpy = vi.fn(async () => ({
      QUOTES_DATA,
      getDailyQuoteIndex,
      DAILY_PROMPTS: [],
    }));
    __resetQuoteLoaderForTest(loaderSpy);

    const firstPromise = loadQuotesCatalog();
    const secondPromise = loadQuotesCatalog();

    expect(secondPromise).toBe(firstPromise);

    const [firstResult, secondResult] = await Promise.all([firstPromise, secondPromise]);
    expect(loaderSpy).toHaveBeenCalledTimes(1);
    expect(firstResult).toBe(secondResult);
  });

  it('falls back safely on rejected chunk load and renders stable non-empty text while pending', async () => {
    const rejectingLoader = vi.fn(async () => {
      throw new Error('Chunk load failed');
    });
    __resetQuoteLoaderForTest(rejectingLoader);

    const fallbackCatalog = await loadQuotesCatalog();
    expect(fallbackCatalog).toEqual([FALLBACK_QUOTE]);

    const fallbackDaily = await loadDailyQuote(new Date('2026-11-23T00:00:00Z'));
    expect(fallbackDaily).toEqual(FALLBACK_QUOTE);

    // Pending state render (SSR / initial paint before useEffect resolves):
    // must not throw and must render non-empty accessible fallback quote text
    __resetQuoteLoaderForTest(() => new Promise(() => {}));
    const theme = createTheme({ palette: { mode: 'dark' } });
    const html = renderToStaticMarkup(
      createElement(
        ThemeProvider,
        { theme },
        createElement(DaylightQuoteCard, { lang: 'vi', variant: 'inline' }),
      ),
    );

    expect(html).toContain(FALLBACK_QUOTE.text.vi);
    expect(html.replace(/<[^>]+>/g, '').trim().length).toBeGreaterThan(10);
  });
});
