import type { ConfigContext, ExpoConfig } from "expo/config";

/**
 * Turns the static app.json into one of two variants, so a development build
 * and the released app can sit on the same phone. Android identifies an app by
 * its package name alone, so sharing one would make each install replace the
 * other.
 *
 * APP_VARIANT is set by eas.json's development profile and by the package.json
 * scripts that start Metro. Unset means production, so forgetting it can never
 * ship a release under the development identity.
 */
const isDevelopment = process.env.APP_VARIANT === "development";

export default function appConfig({ config }: ConfigContext): ExpoConfig {
    // Registers exp+cognis://, the scheme in Metro's QR code. Off for the
    // released app, so scanning one always opens the development build.
    const devClientPlugin: [string, { addGeneratedScheme: boolean }] = [
        "expo-dev-client",
        { addGeneratedScheme: isDevelopment },
    ];

    const base = {
        ...config,
        name: config.name ?? "Cognis",
        slug: config.slug ?? "cognis",
        plugins: [...(config.plugins ?? []), devClientPlugin],
    };

    if (!isDevelopment) return base;

    return {
        ...base,
        name: `${base.name} (Dev)`,
        // Its own scheme too, or Android would have two apps claiming the same
        // verification and password reset links.
        scheme: "cognis-dev",
        android: { ...config.android, package: "com.cognis.app.dev" },
    };
}
