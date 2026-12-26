import { create, type AxiosError } from "axios";

import { getSessionCookie } from "@/lib/auth";
import { ApiClientError } from "./ApiClientError";

import type { ApiFailure } from "./types";

// Every Cognis route lives under /api, so it belongs in the base rather than
// at each call site. Better Auth's own routes don't come through here - its
// client has its own baseURL.
export const api = create({
    baseURL: `${process.env.EXPO_PUBLIC_SERVER_URL}/api`,
    // Browsers leave cookies off requests to another origin unless asked. React
    // Native already defaults to this.
    withCredentials: true,
});

// authClient's own fetch (used only for /api/auth/*) attaches the Better Auth
// session automatically. Every other request needs the same session cookie
// handed to it by hand, except on web where the browser does it.
api.interceptors.request.use(async (config) => {
    const cookie = await getSessionCookie();

    if (cookie) config.headers.set("Cookie", cookie);

    return config;
});

// Normalises every failure into one shape, matching the backend's error
// envelope, so call sites never touch a raw AxiosError.
api.interceptors.response.use(
    (response) => response,
    (error: AxiosError<ApiFailure>) => {
        if (!error.response) {
            return Promise.reject(new ApiClientError(0, "Network error. Check your connection."));
        }

        const { status, data, headers } = error.response;
        const retryAfter = headers["retry-after"];

        return Promise.reject(
            new ApiClientError(
                status,
                data?.message ?? "Something went wrong",
                data?.errors,
                retryAfter ? Number(retryAfter) : undefined,
            ),
        );
    },
);
