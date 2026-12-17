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
        notSet: "Noch keine Steuerung eingetragen. Trag ihre Adresse in den Einstellungen ein (Zahnrad oben rechts).",
    },
    live: {
        picture: "Live-Bild der Matrix",
        streamOff: "Das Live-Bild ist in der Config der Steuerung ausgeschaltet.",
        module: "Läuft gerade",
        noModule: "Kein Modul eingeschaltet",
        off: "Ausgeschaltet",
        panels: "Panels",
        panelOk: "Verbunden",
        panelMissing: "Panel-Dienst läuft nicht",
        fps: "Bilder pro Sekunde",
        brightness: "Helligkeit",
        switchOn: "Einschalten",
        switchOff: "Ausschalten",
    },
    modules: {
        duration: "Dauer (Sekunden)",
        automatic: "automatisch",
        up: "Nach oben",
        down: "Nach unten",
        save: "Speichern",
        reset: "Verwerfen",
        saved: "Gespeichert, die Module starten von vorn.",
        rejected: "Nicht gespeichert",
        failed: "Speichern hat nicht geklappt.",
        invalidJson: "Ungültige Eingabe bei",
    },
    placeholder: "Dieser Bereich kommt in einem der nächsten Schritte.",
};

/** Shape of all texts: every language must have the same keys */
export type Texts = typeof de;
