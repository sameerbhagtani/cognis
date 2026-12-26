import Constants from "expo-constants";
import { Platform } from "react-native";

const scheme = Constants.expoConfig?.scheme;

/**
 * The URL scheme that opens this build of the app: `cognis` when released,
 * `cognis-dev` in a development build. Read from the resolved config rather than
 * repeated here, since app.config.ts is what decides it.
 */
export const APP_SCHEME = (Array.isArray(scheme) ? scheme[0] : scheme) ?? "cognis";

/**
 * A link to one of our own screens, for the API to put in an email. It leads
 * back to wherever it was asked for: this site on web, the app on a phone.
 */
export function buildAppUrl(path: string) {
    if (Platform.OS === "web") return `${window.location.origin}/${path}`;

    return `${APP_SCHEME}://${path}`;
}
