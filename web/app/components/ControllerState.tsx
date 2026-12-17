"use client";

import type { ControllerError } from "../lib/controller";
import { useLanguage } from "../i18n/LanguageProvider";

// Hint in a tab when the controller cannot be reached or is not set up yet

export default function ControllerState({ error }: { error: ControllerError }) {
    const { t } = useLanguage();
    const text = error === "no-controller" ? t.controller.notSet : t.controller.unreachable;
    return <p className="empty-hint controller-state">{text}</p>;
}
