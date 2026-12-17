// Browser side: talk to the controller via this app's server (app/api/controller)

export type ControllerError = "no-controller" | "unreachable" | "error";

export class ControllerRequestError extends Error {
    constructor(public reason: ControllerError, public status: number, public detail?: string) {
        super(reason);
    }
}

/** Calls an endpoint of the controller, e.g. controllerFetch("status") */
export async function controllerFetch<T>(name: string, init?: { method?: string; body?: unknown }): Promise<T> {
    const response = await fetch(`/api/controller/${name}`, {
        method: init?.method ?? "GET",
        headers: { "Content-Type": "application/json" },
        body: init?.body === undefined ? undefined : JSON.stringify(init.body),
        cache: "no-store",
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
        const reason = data?.error === "no-controller" || data?.error === "unreachable" ? data.error : "error";
        // the controller explains rejected input in "detail": a text or a list of problems
        const detail =
            typeof data?.detail === "string"
                ? data.detail
                : Array.isArray(data?.detail)
                  ? data.detail.map((problem: { msg?: string }) => problem.msg).join("; ")
                  : undefined;
        throw new ControllerRequestError(reason, response.status, detail);
    }
    return data as T;
}
