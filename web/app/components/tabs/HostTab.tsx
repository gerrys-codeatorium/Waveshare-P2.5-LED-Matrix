"use client";

import { useCallback, useState } from "react";
import ControllerState from "../ControllerState";
import { ControllerRequestError, controllerFetch, type ControllerError } from "../../lib/controller";
import { usePolling } from "../../lib/usePolling";
import { useLanguage } from "../../i18n/LanguageProvider";

// The computer the controller runs on (e.g. the Raspberry Pi)

interface HostAnswer {
    model: string;
    hostname: string;
    ip: string;
    os: string;
    python: string;
    cpu: { percent: number; cores: number; mhz: number | null; load: number[] };
    temperature: number | null;
    memory: { used: number; total: number; percent: number };
    disk: { used: number; total: number; percent: number };
    uptime: number;
}

function gigabytes(bytes: number): string {
    return (bytes / 1024 ** 3).toFixed(1);
}

export default function HostTab() {
    const { t } = useLanguage();
    const [host, setHost] = useState<HostAnswer | null>(null);
    const [error, setError] = useState<ControllerError | null>(null);

    const load = useCallback(async () => {
        try {
            setHost(await controllerFetch<HostAnswer>("host"));
            setError(null);
        } catch (err) {
            setError(err instanceof ControllerRequestError ? err.reason : "error");
        }
    }, []);
    usePolling(load, 5000);

    if (error) return <ControllerState error={error} />;
    if (!host) return <div className="spinner" />;

    const days = Math.floor(host.uptime / 86400);
    const hours = Math.floor((host.uptime % 86400) / 3600);
    const minutes = Math.floor((host.uptime % 3600) / 60);

    const rows: [string, string][] = [
        [t.host.model, host.model],
        [t.host.os, host.os],
        [t.host.hostname, host.hostname],
        [t.host.ip, host.ip],
        [t.host.cpu, `${host.cpu.percent.toFixed(0)} % · ${host.cpu.cores} ${t.host.cores}${host.cpu.mhz ? ` · ${host.cpu.mhz} MHz` : ""}`],
        [t.host.load, host.cpu.load.join(" · ")],
        [t.host.temperature, host.temperature === null ? "–" : `${host.temperature.toFixed(1)} °C`],
        [t.host.memory, `${gigabytes(host.memory.used)} / ${gigabytes(host.memory.total)} GB (${host.memory.percent.toFixed(0)} %)`],
        [t.host.disk, `${gigabytes(host.disk.used)} / ${gigabytes(host.disk.total)} GB (${host.disk.percent.toFixed(0)} %)`],
        [t.host.uptime, `${days} ${t.host.days} ${hours} ${t.host.hours} ${minutes} ${t.host.minutes}`],
        [t.host.python, host.python],
    ];

    return (
        <div>
            {rows.map(([label, value]) => (
                <div className="data-row" key={label}>
                    <span>{label}</span>
                    <span className="text-large">{value}</span>
                </div>
            ))}
        </div>
    );
}
