'use client';

import {
  createContext,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
const CMS_URL = `${API_BASE}/api/v1/cms/content`;

const LANDING_LANG_KEY = 'lomex_landing_lang';

function readStoredLandingLang() {
  if (typeof window === 'undefined') return null;
  try {
    const s = localStorage.getItem(LANDING_LANG_KEY);
    if (s === 'sv' || s === 'en') return s;
  } catch {}
  return null;
}

const LandingContentContext = createContext({});

const LandingLangContext = createContext({
  lang: 'en',
  setLang: () => {},
});

export function useLandingLanguage() {
  return useContext(LandingLangContext);
}

/**
 * @param {string} section
 * @param {string} key
 * @param {{ en: string, sv?: string } | string} fallbacks  If string, used for both languages.
 */
export function useCMS(section, key, fallbacks) {
  const content = useContext(LandingContentContext);
  const { lang } = useLandingLanguage();
  const en =
    typeof fallbacks === 'string' ? fallbacks : fallbacks?.en ?? '';
  const sv =
    typeof fallbacks === 'string'
      ? fallbacks
      : fallbacks?.sv !== undefined
        ? fallbacks.sv
        : en;
  const fallback = lang === 'sv' ? sv : en;
  return content?.[section]?.[key]?.[lang] ?? fallback;
}

export function LandingContentProvider({ children }) {
  const [content, setContent] = useState({});
  const [lang, setLangState] = useState('en');

  useEffect(() => {
    const stored = readStoredLandingLang();
    if (!stored) return;
    startTransition(() => {
      setLangState(stored);
    });
  }, []);

  const setLang = useCallback((next) => {
    setLangState(next);
    try {
      localStorage.setItem(LANDING_LANG_KEY, next);
    } catch {}
  }, []);

  useEffect(() => {
    fetch(CMS_URL)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.content) setContent(data.content);
      })
      .catch(() => {});
  }, []);

  const langValue = useMemo(() => ({ lang, setLang }), [lang, setLang]);

  return (
    <LandingLangContext.Provider value={langValue}>
      <LandingContentContext.Provider value={content}>
        {children}
      </LandingContentContext.Provider>
    </LandingLangContext.Provider>
  );
}
