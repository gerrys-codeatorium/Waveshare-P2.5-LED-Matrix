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
    controller: {
        title: "Steuerung",
        save: "Speichern",
        hint: "Adresse der Steuerung, z. B. http://raspberrypi:8080",
        checking: "Verbindung wird geprüft …",
        ok: "Verbunden, Panels bereit.",
        noPanel: "Verbunden, aber der Panel-Dienst läuft nicht.",
        unreachable: "Die Steuerung ist nicht erreichbar.",
        invalid: "Ungültige Adresse: nur http:// oder https:// mit Rechnername und Port, ohne Pfad.",
        saveFailed: "Speichern hat nicht geklappt.",
    },
    placeholder: "Dieser Bereich kommt in einem der nächsten Schritte.",
};

/** Shape of all texts: every language must have the same keys */
export type Texts = typeof de;
