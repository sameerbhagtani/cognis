import { createAuthClient } from "better-auth/react";
import { expoClient } from "@better-auth/expo/client";
import * as SecureStore from "expo-secure-store";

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
