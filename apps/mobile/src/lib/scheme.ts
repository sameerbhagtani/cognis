import Constants from "expo-constants";

const scheme = Constants.expoConfig?.scheme;

/**
 * The URL scheme that opens this build of the app: `cognis` when released,
 * `cognis-dev` in a development build. Read from the resolved config rather than
 * repeated here, since app.config.ts is what decides it.
 */
export const APP_SCHEME = (Array.isArray(scheme) ? scheme[0] : scheme) ?? "cognis";
