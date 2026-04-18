'use client';

import { createContext, useContext, useEffect, useState } from 'react';

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
const CMS_URL = `${API_BASE}/api/v1/cms/content`;

const LandingContentContext = createContext({});

export function LandingContentProvider({ children }) {
  const [content, setContent] = useState({});

  useEffect(() => {
    fetch(CMS_URL)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data?.content) setContent(data.content); })
      .catch(() => {});
  }, []);

  return (
    <LandingContentContext.Provider value={content}>
      {children}
    </LandingContentContext.Provider>
  );
}

/**
 * Returns the CMS value for a given section/key in the requested language.
 * Falls back to `fallback` if the CMS hasn't loaded or the key doesn't exist.
 *
 * @param {string} section  e.g. 'hero'
 * @param {string} key      e.g. 'headline'
 * @param {string} lang     'en' | 'sv'  (defaults to 'en')
 * @param {string} fallback Default text shown before CMS loads
 */
export function useCMS(section, key, lang = 'en', fallback = '') {
  const content = useContext(LandingContentContext);
  return content?.[section]?.[key]?.[lang] ?? fallback;
}
