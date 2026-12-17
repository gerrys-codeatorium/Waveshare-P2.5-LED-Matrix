"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { de, type Texts } from "./de";
import { en } from "./en";

// Language of the app's own texts, stored in the browser.
// Without a stored choice the browser language decides (German or English).

export const LANGUAGES = {
    de: { label: "Deutsch", texts: de },
    en: { label: "English", texts: en },
} satisfies Record<string, { label: string; texts: Texts }>;

export type Language = keyof typeof LANGUAGES;

const STORAGE_KEY = "ledmatrix.language";

interface LanguageContextValue {
    language: Language;
    setLanguage: (language: Language) => void;
    /** Texts in the current language */
    t: Texts;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function isLanguage(value: string | null): value is Language {
    return value !== null && value in LANGUAGES;
}

function initialLanguage(): Language {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (isLanguage(stored)) return stored;
    } catch {
        // Storage blocked (e.g. private mode)
    }
    return navigator.language.toLowerCase().startsWith("de") ? "de" : "en";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
    const [language, setLanguageState] = useState<Language>("en");

    // Only in the browser: read the stored choice or the browser language
    useEffect(() => {
        setLanguageState(initialLanguage());
    }, []);

    useEffect(() => {
        document.documentElement.lang = language;
    }, [language]);

    const setLanguage = (next: Language) => {
        setLanguageState(next);
        try {
            localStorage.setItem(STORAGE_KEY, next);
        } catch {
            // Storage blocked: the choice only lasts until reload
        }
    };

    return (
        <LanguageContext.Provider value={{ language, setLanguage, t: LANGUAGES[language].texts }}>
            {children}
        </LanguageContext.Provider>
    );
}

/** Current language, a function to change it and the texts */
export function useLanguage(): LanguageContextValue {
    const value = useContext(LanguageContext);
    if (!value) throw new Error("useLanguage needs a LanguageProvider around it");
    return value;
}
