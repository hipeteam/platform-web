import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProviderWrapper, useLanguage } from '@/lib/language-context';
import { dictionaries, translate, type I18nKey } from '../index';

function collectLeafEntries(
  obj: Record<string, unknown>,
  prefix = ''
): Array<[string, string]> {
  const entries: Array<[string, string]> = [];
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') {
      entries.push([path, value]);
    } else if (typeof value === 'object' && value !== null) {
      entries.push(...collectLeafEntries(value as Record<string, unknown>, path));
    }
  }
  return entries;
}

function createStorageStub(initialLang: 'vi' | 'en') {
  const store = new Map<string, string>([['daylight-lang', initialLang]]);
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size;
    },
  };
}

function ProbeConsumer() {
  const { lang, tr, t } = useLanguage();
  return React.createElement(
    'div',
    null,
    `${lang}|${tr('nav.gamesShort')}|${tr('ui.typeToConfirm', { text: 'DELETE' })}|${t('Cũ', 'Legacy')}`
  );
}

describe('type-safe i18n dictionary', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('maintains 100% key parity between vi and en with no empty strings', () => {
    const viEntries = collectLeafEntries(dictionaries.vi);
    const enEntries = collectLeafEntries(dictionaries.en);

    expect(viEntries.length).toBeGreaterThan(0);
    expect(viEntries.map(([k]) => k).sort()).toEqual(enEntries.map(([k]) => k).sort());

    for (const [key, val] of viEntries) {
      expect(val.trim().length, `vi key "${key}" should be non-empty`).toBeGreaterThan(0);
    }
    for (const [key, val] of enEntries) {
      expect(val.trim().length, `en key "${key}" should be non-empty`).toBeGreaterThan(0);
    }
  });

  it('translates keys for vi and en and supports {param} interpolation', () => {
    expect(translate('vi', 'common.confirm')).toBe('Xác nhận');
    expect(translate('en', 'common.confirm')).toBe('Confirm');

    expect(translate('vi', 'ui.typeToConfirm', { text: 'YES' })).toBe(
      'Nhập "YES" để xác nhận'
    );
    expect(translate('en', 'ui.typeToConfirm', { text: 'YES' })).toBe(
      'Type "YES" to confirm'
    );
    expect(
      translate('en', 'route.errorBadge', { status: 404, label: 'NOT FOUND' })
    ).toBe('ERROR 404 • NOT FOUND');

    // Every dictionary key resolves cleanly via translate()
    for (const [key] of collectLeafEntries(dictionaries.vi)) {
      expect(translate('vi', key as I18nKey)).not.toBe(key);
      expect(translate('en', key as I18nKey)).not.toBe(key);
    }
  });

  it('exposes tr() alongside backward-compatible t() through LanguageProviderWrapper', () => {
    vi.stubGlobal('localStorage', createStorageStub('vi'));
    const viHtml = renderToStaticMarkup(
      React.createElement(
        LanguageProviderWrapper,
        null,
        React.createElement(ProbeConsumer)
      )
    );
    expect(viHtml).toContain('vi|Trò chơi|Nhập &quot;DELETE&quot; để xác nhận|Cũ');

    vi.stubGlobal('localStorage', createStorageStub('en'));
    const enHtml = renderToStaticMarkup(
      React.createElement(
        LanguageProviderWrapper,
        null,
        React.createElement(ProbeConsumer)
      )
    );
    expect(enHtml).toContain('en|Games|Type &quot;DELETE&quot; to confirm|Legacy');
  });
});
