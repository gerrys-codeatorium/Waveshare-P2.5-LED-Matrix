"use client";

import { useEffect, useState } from "react";
import ControllerState from "../ControllerState";
import { ControllerRequestError, controllerFetch, type ControllerError } from "../../lib/controller";
import { useLanguage } from "../../i18n/LanguageProvider";

// Panel settings from the controller's config (read only)

interface ConfigAnswer {
    hardware: {
        rows: number;
        cols: number;
        chain_length: number;
        parallel: number;
        hardware_mapping: string;
        gpio_slowdown: number;
        rgb_sequence: string;
        width: number;
        height: number;
    };
    fps: number;
    language: string;
}

export default function HardwareTab() {
    const { t } = useLanguage();
    const [config, setConfig] = useState<ConfigAnswer | null>(null);
    const [error, setError] = useState<ControllerError | null>(null);

    useEffect(() => {
        controllerFetch<ConfigAnswer>("config")
            .then(setConfig)
            .catch((err) => setError(err instanceof ControllerRequestError ? err.reason : "error"));
    }, []);

    if (error) return <ControllerState error={error} />;
    if (!config) return <div className="spinner" />;

    const hw = config.hardware;
    const rows: [string, string][] = [
        [t.hardware.size, `${hw.width} × ${hw.height} px`],
        [t.hardware.panel, `${hw.cols} × ${hw.rows} px`],
        [t.hardware.chain, `${hw.chain_length} × ${hw.parallel}`],
        [t.hardware.mapping, hw.hardware_mapping],
        [t.hardware.slowdown, String(hw.gpio_slowdown)],
        [t.hardware.colors, hw.rgb_sequence],
        [t.hardware.fps, String(config.fps)],
        [t.hardware.language, config.language],
    ];

    return (
        <div>
            {rows.map(([label, value]) => (
                <div className="data-row" key={label}>
                    <span>{label}</span>
                    <span className="text-large">{value}</span>
                </div>
            ))}
            <p className="settings__hint">{t.hardware.hint}</p>
        </div>
    );
}
