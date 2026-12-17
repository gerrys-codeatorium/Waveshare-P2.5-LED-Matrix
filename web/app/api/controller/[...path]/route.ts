import type { NextRequest } from "next/server";
import { loadSettings } from "../../../lib/settings";

// Passes requests from the browser on to the controller (only via this server).
// Only the controller's own endpoints are allowed, nothing else can be reached.

const ALLOWED: Record<string, string[]> = {
    status: ["GET"],
    power: ["POST"],
    brightness: ["PUT"],
    config: ["GET"],
    modules: ["GET", "PUT"],
    host: ["GET"],
    stream: ["GET"],
};

const TIMEOUT = 5000; // ms, not for the live stream

async function forward(request: NextRequest, ctx: RouteContext<"/api/controller/[...path]">) {
    const { path } = await ctx.params;
    const name = path.join("/");
    if (!ALLOWED[name]?.includes(request.method)) {
        return Response.json({ error: "not-allowed" }, { status: 404 });
    }

    const { controllerUrl } = await loadSettings();
    if (!controllerUrl) {
        return Response.json({ error: "no-controller" }, { status: 503 });
    }

    const isStream = name === "stream";
    // end the request to the controller when the browser leaves, and after a timeout
    const signal = isStream ? request.signal : AbortSignal.any([request.signal, AbortSignal.timeout(TIMEOUT)]);

    let response: Response;
    try {
        response = await fetch(`${controllerUrl}/api/${name}`, {
            method: request.method,
            headers: { "Content-Type": "application/json" },
            body: request.method === "GET" ? undefined : await request.text(),
            signal,
            cache: "no-store",
        });
    } catch {
        return Response.json({ error: "unreachable" }, { status: 502 });
    }

    return new Response(response.body, {
        status: response.status,
        headers: {
            "Content-Type": response.headers.get("Content-Type") ?? "application/json",
            "Cache-Control": "no-cache",
        },
    });
}

export { forward as GET, forward as POST, forward as PUT };
