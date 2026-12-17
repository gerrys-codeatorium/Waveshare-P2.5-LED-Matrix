// English texts of the app. The template brings its own texts.

import type { Texts } from "./de";

export const en: Texts = {
    tabs: {
        live: "Live",
        modules: "Modules",
        hardware: "Hardware",
        host: "Host",
    },
    settings: {
        language: "Language",
    },
    controller: {
        title: "Controller",
        save: "Save",
        hint: "Address of the controller, e.g. http://raspberrypi:8080",
        checking: "Checking the connection …",
        ok: "Connected, panels ready.",
        noPanel: "Connected, but the panel service is not running.",
        unreachable: "The controller cannot be reached.",
        invalid: "Invalid address: only http:// or https:// with host name and port, no path.",
        saveFailed: "Saving did not work.",
    },
    placeholder: "This part comes in one of the next steps.",
};
