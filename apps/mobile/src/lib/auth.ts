import { createAuthClient } from "better-auth/react";
import { expoClient } from "@better-auth/expo/client";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import { APP_SCHEME } from "./scheme";

export const authClient = createAuthClient({
    baseURL: process.env.EXPO_PUBLIC_SERVER_URL,

    plugins: [
        expoClient({
            scheme: APP_SCHEME,
            storagePrefix: "cognis",
            storage: SecureStore,
        }),
    ],
});

/**
 * The session cookie, for requests that don't go through authClient. Null when
 * there is nothing to attach by hand: signed out, or on web, where the browser
 * holds the cookie, sends it itself and never lets a page read it.
 */
export async function getSessionCookie(): Promise<string | null> {
    if (Platform.OS === "web") return null;

    return (await authClient.getCookie()) || null;
}
