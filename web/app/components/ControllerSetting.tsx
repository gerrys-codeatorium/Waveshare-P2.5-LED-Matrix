"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ControllerRequestError, controllerFetch } from "../lib/controller";
import { usePolling } from "../lib/usePolling";
import { useLanguage } from "../i18n/LanguageProvider";

// Section in the settings popup: address of the controller.
// While the settings are open, the connection is checked every few seconds by itself.

type Connection = "idle" | "checking" | "ok" | "no-panel" | "unreachable";
type SaveError = "invalid" | "failed";

const CHECK_INTERVAL = 5000; // ms

interface StatusAnswer {
    panel: boolean;
}

export default function ControllerSetting() {
    const { t } = useLanguage();
    const [address, setAddress] = useState("");
    const [connection, setConnection] = useState<Connection>("checking");
    const [saveError, setSaveError] = useState<SaveError | null>(null);
    const [saving, setSaving] = useState(false);

    // Ask the controller via the app's server; without a stored address there is nothing to check
    const check = useCallback(async () => {
        try {
            const status = await controllerFetch<StatusAnswer>("status");
            setConnection(status.panel ? "ok" : "no-panel");
        } catch (error) {
            const notSet = error instanceof ControllerRequestError && error.reason === "no-controller";
            setConnection(notSet ? "idle" : "unreachable");
        }
    }, []);
    usePolling(check, CHECK_INTERVAL);

    // Stored address when the settings open
    useEffect(() => {
        fetch("/api/settings", { cache: "no-store" })
            .then((response) => response.json())
            .then((settings: { controllerUrl: string }) => setAddress(settings.controllerUrl))
            .catch(() => setSaveError("failed"));
    }, []);

    const save = async (event: FormEvent) => {
        event.preventDefault();
        setSaving(true);
        try {
            const response = await fetch("/api/settings", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ controllerUrl: address }),
            });
            if (!response.ok) {
                setSaveError(response.status === 422 ? "invalid" : "failed");
                return;
            }
            const settings = (await response.json()) as { controllerUrl: string };
            setAddress(settings.controllerUrl);
            setConnection("checking");
            await check();
        } catch {
            setSaveError("failed");
        } finally {
            setSaving(false);
        }
    };

    const state = saveError ?? connection;
    const hint = {
        idle: t.controller.hint,
        checking: t.controller.checking,
        ok: t.controller.ok,
        "no-panel": t.controller.noPanel,
        unreachable: t.controller.unreachable,
        invalid: t.controller.invalid,
        failed: t.controller.saveFailed,
    }[state];

    return (
        <section className="settings__section">
            <h4 className="settings__title">{t.controller.title}</h4>
            <form className="field-group" onSubmit={save}>
                <input
                    className="field"
                    type="url"
                    inputMode="url"
                    placeholder="http://raspberrypi:8080"
                    value={address}
                    onChange={(event) => {
                        setAddress(event.target.value);
                        setSaveError(null);
                    }}
                    aria-label={t.controller.title}
                />
                <button type="submit" className="button button--primary" disabled={saving}>
                    {t.controller.save}
                </button>
            </form>
            <p className={`settings__hint controller-setting__state controller-setting__state--${state}`}>{hint}</p>
        </section>
    );
}
