import React, { createContext, useContext, useEffect, useState } from 'react';

export type Lang = 'ar' | 'en';
export type Theme = 'light' | 'dark';

type Prefs = { lang: Lang; theme: Theme; setLang: (l: Lang) => void; setTheme: (t: Theme) => void; toggleLang: () => void; toggleTheme: () => void };

const Ctx = createContext<Prefs>({ lang: 'ar', theme: 'light', setLang: () => {}, setTheme: () => {}, toggleLang: () => {}, toggleTheme: () => {} });

/** Current language, readable from plain modules such as format helpers. */
export let currentLang: Lang = 'ar';
export function setCurrentLang(l: Lang) { currentLang = l; }

export function PrefsProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem('amlak.lang') as Lang) || 'ar');
  const [theme, setThemeState] = useState<Theme>(() => (localStorage.getItem('amlak.theme') as Theme) || 'light');

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    setCurrentLang(lang);
    localStorage.setItem('amlak.lang', lang);
  }, [lang]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('amlak.theme', theme);
  }, [theme]);

  const value: Prefs = {
    lang, theme,
    setLang: setLangState,
    setTheme: setThemeState,
    toggleLang: () => setLangState((l) => (l === 'ar' ? 'en' : 'ar')),
    toggleTheme: () => setThemeState((t) => (t === 'light' ? 'dark' : 'light')),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrefs() { return useContext(Ctx); }
