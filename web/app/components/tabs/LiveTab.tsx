"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ControllerState from "../ControllerState";
import { ControllerRequestError, controllerFetch, type ControllerError } from "../../lib/controller";
import { usePolling } from "../../lib/usePolling";
import { useLanguage } from "../../i18n/LanguageProvider";

// Live picture of the matrix, power on/off and brightness

interface Status {
    power: boolean;
    module: string | null;
    fps: number;
    brightness: number;
    panel: boolean;
}

const BRIGHTNESS_DELAY = 400; // ms after the last change, so the Pi does not save every step

function reasonOf(error: unknown): ControllerError {
    return error instanceof ControllerRequestError ? error.reason : "error";
}

/** Draws one stream message "128x64:<base64 RGB>" on the canvas */
function drawFrame(canvas: HTMLCanvasElement, message: string) {
    const [size, data] = message.split(":", 2);
    const [width, height] = size.split("x").map(Number);
    const rgb = Uint8Array.from(atob(data), (char) => char.charCodeAt(0));
    if (rgb.length !== width * height * 3) return;

    if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
    }
    const context = canvas.getContext("2d");
    if (!context) return;
    const image = context.createImageData(width, height);
    for (let i = 0, j = 0; i < rgb.length; i += 3, j += 4) {
        image.data[j] = rgb[i];
        image.data[j + 1] = rgb[i + 1];
        image.data[j + 2] = rgb[i + 2];
        image.data[j + 3] = 255;
    }
    context.putImageData(image, 0, 0);
}

export default function LiveTab() {
    const { t } = useLanguage();
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [status, setStatus] = useState<Status | null>(null);
    const [error, setError] = useState<ControllerError | null>(null);
    const [streamOn, setStreamOn] = useState<boolean | null>(null);
    const streamChecked = useRef(false);
    const [brightness, setBrightness] = useState<number | null>(null);
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        try {
            setStatus(await controllerFetch<Status>("status"));
            setError(null);
            // Once connected: is the live picture switched on in the controller's config?
            if (!streamChecked.current) {
                const config = await controllerFetch<{ stream: boolean }>("config");
                streamChecked.current = true;
                setStreamOn(config.stream);
            }
        } catch (err) {
            setError(reasonOf(err));
        }
    }, []);
    usePolling(load, 2000);

    // Live picture: only while the tab is open and the page is visible
    useEffect(() => {
        if (!streamOn) return;
        let source: EventSource | null = null;

        const open = () => {
            source = new EventSource("/api/controller/stream");
            source.onmessage = (event) => {
                if (canvasRef.current) drawFrame(canvasRef.current, event.data);
            };
        };
        const close = () => {
            source?.close();
            source = null;
        };
        const onVisibility = () => (document.hidden ? close() : open());

        if (!document.hidden) open();
        document.addEventListener("visibilitychange", onVisibility);
        return () => {
            close();
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }, [streamOn]);

    // Send the brightness a moment after the slider stops
    useEffect(() => {
        if (brightness === null) return;
        const timer = setTimeout(async () => {
            try {
                setStatus(await controllerFetch<Status>("brightness", { method: "PUT", body: { value: brightness } }));
            } catch (err) {
                setError(reasonOf(err));
            }
            setBrightness(null);
        }, BRIGHTNESS_DELAY);
        return () => clearTimeout(timer);
    }, [brightness]);

    const togglePower = async () => {
        if (!status) return;
        setBusy(true);
        try {
            setStatus(await controllerFetch<Status>("power", { method: "POST", body: { on: !status.power } }));
        } catch (err) {
            setError(reasonOf(err));
        }
        setBusy(false);
    };

    if (error) return <ControllerState error={error} />;
    if (!status) return <div className="spinner" />;

    const shownBrightness = brightness ?? status.brightness;

    return (
        <div className="live">
            {streamOn === false ? (
                <p className="empty-hint">{t.live.streamOff}</p>
            ) : (
                <canvas ref={canvasRef} className="live__picture" aria-label={t.live.picture} />
            )}

            <div className="data-row">
                <span>{t.live.module}</span>
                <span className="text-large">{status.power ? status.module ?? t.live.noModule : t.live.off}</span>
            </div>
            <div className="data-row">
                <span>{t.live.panels}</span>
                <span className="text-large">{status.panel ? t.live.panelOk : t.live.panelMissing}</span>
            </div>
            {status.power && (
                <div className="data-row">
                    <span>{t.live.fps}</span>
                    <span className="text-large">{status.fps.toFixed(0)}</span>
                </div>
            )}

            <div className="form__field">
                <label className="label" htmlFor="brightness">
                    {t.live.brightness}: {shownBrightness} %
                </label>
                <input
                    id="brightness"
                    className="live__slider"
                    type="range"
                    min={0}
                    max={100}
                    value={shownBrightness}
                    onChange={(event) => setBrightness(Number(event.target.value))}
                />
            </div>

            <button
                type="button"
                className={`button ${status.power ? "button--danger" : "button--primary"}`}
                onClick={togglePower}
                disabled={busy}
            >
                {status.power ? t.live.switchOff : t.live.switchOn}
            </button>
        </div>
    );
}
