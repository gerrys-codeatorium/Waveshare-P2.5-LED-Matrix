// German texts of the app. The template brings its own texts.

export const de = {
    tabs: {
        live: "Live",
        modules: "Module",
        hardware: "Hardware",
        host: "Host",
    },
    settings: {
        language: "Sprache",
    },
    placeholder: "Dieser Bereich kommt in einem der nächsten Schritte.",
};

/** Shape of all texts: every language must have the same keys */
export type Texts = typeof de;
