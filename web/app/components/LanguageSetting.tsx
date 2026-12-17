"use client";

import { LANGUAGES, useLanguage, type Language } from "../i18n/LanguageProvider";

// Section in the settings popup: switch between the app languages

export default function LanguageSetting() {
    const { language, setLanguage, t } = useLanguage();

    return (
        <section className="settings__section">
            <h4 className="settings__title">{t.settings.language}</h4>
            <div className="segmented" role="radiogroup" aria-label={t.settings.language}>
                {(Object.keys(LANGUAGES) as Language[]).map((id) => (
                    <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={language === id}
                        className={`segmented__option${language === id ? " is-selected" : ""}`}
                        onClick={() => setLanguage(id)}
                    >
                        {LANGUAGES[id].label}
                    </button>
                ))}
            </div>
        </section>
    );
}
