"use client";

import { useEffect } from "react";

/**
 * Calls load() right away and then every few milliseconds, but only while the
 * page is visible. Saves requests (and work on the Pi) when nobody is looking.
 */
export function usePolling(load: () => void, interval: number) {
    useEffect(() => {
        let timer: ReturnType<typeof setInterval> | undefined;

        const start = () => {
            load();
            timer = setInterval(load, interval);
        };
        const stop = () => clearInterval(timer);
        const onVisibility = () => (document.hidden ? stop() : start());

        if (!document.hidden) start();
        document.addEventListener("visibilitychange", onVisibility);
        return () => {
            stop();
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }, [load, interval]);
}
