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
        notSet: "No controller set yet. Enter its address in the settings (gear at the top right).",
    },
    live: {
        picture: "Live picture of the matrix",
        streamOff: "The live picture is switched off in the controller's config.",
        module: "Running now",
        noModule: "No module switched on",
        off: "Switched off",
        panels: "Panels",
        panelOk: "Connected",
        panelMissing: "Panel service not running",
        fps: "Frames per second",
        brightness: "Brightness",
        switchOn: "Switch on",
        switchOff: "Switch off",
    },
    modules: {
        duration: "Duration (seconds)",
        automatic: "automatic",
        up: "Move up",
        down: "Move down",
        save: "Save",
        reset: "Discard",
        saved: "Saved, the modules start from the beginning.",
        rejected: "Not saved",
        failed: "Saving did not work.",
        invalidJson: "Invalid input in",
    },
    placeholder: "This part comes in one of the next steps.",
};
