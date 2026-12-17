import { loadSettings, normalizeControllerUrl, saveSettings } from "../../lib/settings";

// Settings of the web app: read and change the controller address

export async function GET() {
    return Response.json(await loadSettings());
}

export async function PUT(request: Request) {
    const body = (await request.json().catch(() => null)) as { controllerUrl?: unknown } | null;
    const input = typeof body?.controllerUrl === "string" ? body.controllerUrl : "";
    const controllerUrl = normalizeControllerUrl(input);
    if (!controllerUrl) {
        return Response.json({ error: "invalid-url" }, { status: 422 });
    }
    await saveSettings({ controllerUrl });
    return Response.json({ controllerUrl });
}
