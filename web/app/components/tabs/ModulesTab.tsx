"use client";

import { useCallback, useEffect, useState } from "react";
import ControllerState from "../ControllerState";
import { ControllerRequestError, controllerFetch, type ControllerError } from "../../lib/controller";
import { useLanguage } from "../../i18n/LanguageProvider";

// Module list of the controller: on/off, order, duration and options.
// Changes are only sent with "Save"; the controller checks them before it saves.

interface ModuleAnswer {
    index: number;
    type: string;
    enabled: boolean;
    duration: number | null;
    options: Record<string, unknown>;
}

/** One option as an input field: simple values directly, lists and groups as JSON text */
type OptionField =
    | { kind: "text"; value: string }
    | { kind: "number"; value: string }
    | { kind: "bool"; value: boolean }
    | { kind: "json"; value: string };

interface ModuleEdit {
    index: number;
    type: string;
    enabled: boolean;
    duration: string; // "" = the module decides
    options: Record<string, OptionField>;
}

function toField(value: unknown): OptionField {
    if (typeof value === "boolean") return { kind: "bool", value };
    if (typeof value === "number") return { kind: "number", value: String(value) };
    if (typeof value === "string") return { kind: "text", value };
    return { kind: "json", value: JSON.stringify(value) };
}

function toEdit(module: ModuleAnswer): ModuleEdit {
    return {
        index: module.index,
        type: module.type,
        enabled: module.enabled,
        duration: module.duration === null ? "" : String(module.duration),
        options: Object.fromEntries(Object.entries(module.options).map(([key, value]) => [key, toField(value)])),
    };
}

/** Back to values for the controller; throws with the option name if a JSON text is broken */
function fromField(key: string, field: OptionField): unknown {
    if (field.kind === "bool" || field.kind === "text") return field.value;
    if (field.kind === "number") return Number(field.value);
    try {
        return JSON.parse(field.value);
    } catch {
        throw new Error(key);
    }
}

export default function ModulesTab() {
    const { t } = useLanguage();
    const [modules, setModules] = useState<ModuleEdit[] | null>(null);
    const [error, setError] = useState<ControllerError | null>(null);
    const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        try {
            const answer = await controllerFetch<ModuleAnswer[]>("modules");
            setModules(answer.map(toEdit));
            setError(null);
        } catch (err) {
            setError(err instanceof ControllerRequestError ? err.reason : "error");
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const change = (position: number, update: Partial<ModuleEdit>) => {
        setModules((list) => list && list.map((module, i) => (i === position ? { ...module, ...update } : module)));
        setMessage(null);
    };

    const changeOption = (position: number, key: string, field: OptionField) => {
        setModules((list) =>
            list && list.map((module, i) => (i === position ? { ...module, options: { ...module.options, [key]: field } } : module)),
        );
        setMessage(null);
    };

    const move = (position: number, step: -1 | 1) => {
        setModules((list) => {
            if (!list) return list;
            const target = position + step;
            if (target < 0 || target >= list.length) return list;
            const next = [...list];
            [next[position], next[target]] = [next[target], next[position]];
            return next;
        });
        setMessage(null);
    };

    const save = async () => {
        if (!modules) return;
        let body;
        try {
            body = modules.map((module) => ({
                index: module.index,
                type: module.type,
                enabled: module.enabled,
                duration: module.duration === "" ? null : Number(module.duration),
                options: Object.fromEntries(Object.entries(module.options).map(([key, field]) => [key, fromField(key, field)])),
            }));
        } catch (err) {
            setMessage({ ok: false, text: `${t.modules.invalidJson}: ${(err as Error).message}` });
            return;
        }

        setSaving(true);
        try {
            const answer = await controllerFetch<ModuleAnswer[]>("modules", { method: "PUT", body });
            setModules(answer.map(toEdit));
            setMessage({ ok: true, text: t.modules.saved });
        } catch (err) {
            const detail = err instanceof ControllerRequestError ? err.detail : undefined;
            setMessage({ ok: false, text: detail ? `${t.modules.rejected}: ${detail}` : t.modules.failed });
        }
        setSaving(false);
    };

    if (error) return <ControllerState error={error} />;
    if (!modules) return <div className="spinner" />;

    return (
        <div className="modules">
            {modules.map((module, position) => (
                <section key={`${module.index}-${position}`} className={`module${module.enabled ? "" : " module--off"}`}>
                    <div className="module__header">
                        <label className="module__switch">
                            <input
                                type="checkbox"
                                checked={module.enabled}
                                onChange={(event) => change(position, { enabled: event.target.checked })}
                            />
                            <span className="module__type">{module.type}</span>
                        </label>
                        <div className="module__order">
                            <button
                                type="button"
                                className="icon-button"
                                onClick={() => move(position, -1)}
                                disabled={position === 0}
                                aria-label={t.modules.up}
                            >
                                ↑
                            </button>
                            <button
                                type="button"
                                className="icon-button"
                                onClick={() => move(position, 1)}
                                disabled={position === modules.length - 1}
                                aria-label={t.modules.down}
                            >
                                ↓
                            </button>
                        </div>
                    </div>

                    <div className="module__fields">
                        <div className="form__field">
                            <label className="label" htmlFor={`duration-${position}`}>
                                {t.modules.duration}
                            </label>
                            <input
                                id={`duration-${position}`}
                                className="field"
                                type="number"
                                min={0.1}
                                step="any"
                                placeholder={t.modules.automatic}
                                value={module.duration}
                                onChange={(event) => change(position, { duration: event.target.value })}
                            />
                        </div>

                        {Object.entries(module.options).map(([key, field]) => (
                            <div className="form__field" key={key}>
                                <label className="label label--normal" htmlFor={`${key}-${position}`}>
                                    {key}
                                </label>
                                {field.kind === "bool" ? (
                                    <input
                                        id={`${key}-${position}`}
                                        type="checkbox"
                                        checked={field.value}
                                        onChange={(event) => changeOption(position, key, { kind: "bool", value: event.target.checked })}
                                    />
                                ) : (
                                    <input
                                        id={`${key}-${position}`}
                                        className="field"
                                        type={field.kind === "number" ? "number" : "text"}
                                        step="any"
                                        value={field.value}
                                        onChange={(event) => changeOption(position, key, { ...field, value: event.target.value })}
                                    />
                                )}
                            </div>
                        ))}
                    </div>
                </section>
            ))}

            {message && <p className={`modules__message${message.ok ? "" : " modules__message--error"}`}>{message.text}</p>}

            <div className="settings__buttons">
                <button type="button" className="button button--secondary" onClick={load} disabled={saving}>
                    {t.modules.reset}
                </button>
                <button type="button" className="button button--primary" onClick={save} disabled={saving}>
                    {t.modules.save}
                </button>
            </div>
        </div>
    );
}
