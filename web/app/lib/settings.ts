import "server-only";

import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

// Settings of the web app, kept on the server in data/settings.json.
// In Docker the data folder is a volume, so the settings survive updates.

const DATA_DIR = process.env.DATA_DIR ?? path.join(process.cwd(), "data");
const FILE = path.join(DATA_DIR, "settings.json");

export interface Settings {
    /** Address of the controller, e.g. http://raspberrypi:8080 */
    controllerUrl: string;
}

interface StoredSettings {
    controllerUrl?: string;
}

async function readStored(): Promise<StoredSettings> {
    try {
        return JSON.parse(await readFile(FILE, "utf8")) as StoredSettings;
    } catch {
        return {}; // no file yet or unreadable: use the defaults
    }
}

/** The stored settings; without a stored address CONTROLLER_URL is the start value */
export async function loadSettings(): Promise<Settings> {
    const stored = await readStored();
    return { controllerUrl: stored.controllerUrl ?? process.env.CONTROLLER_URL ?? "" };
}

export async function saveSettings(settings: Settings): Promise<void> {
    await mkdir(DATA_DIR, { recursive: true });
    // write to a temporary file first, so a crash never leaves half a file
    const tmp = `${FILE}.tmp`;
    await writeFile(tmp, JSON.stringify(settings, null, 4) + "\n", "utf8");
    await rename(tmp, FILE);
}

/**
 * Checks an address typed in by the user and brings it into one form:
 * only http or https, no user name or password, no path, no trailing slash.
 * Returns null if the address is not allowed.
 */
export function normalizeControllerUrl(input: string): string | null {
    let url: URL;
    try {
        url = new URL(input.trim());
    } catch {
        return null;
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    if (url.pathname !== "/" || url.search || url.hash) return null;
    return url.origin;
}
