import { AndroidConfig, withAndroidStyles } from "expo/config-plugins";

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

/**
 * Android paints a yellow overlay on any field it has autofilled. It comes from
 * the native theme and is drawn on top of the input, so no React Native style
 * reaches it. Clearing it there leaves autofill itself working.
 *
 * The value has to be a resource reference: Android looks this one up by id, so
 * a literal colour would not be found.
 */
function withoutAutofillHighlight(config: ExpoConfig): ExpoConfig {
    return withAndroidStyles(config, (modConfig) => {
        modConfig.modResults = AndroidConfig.Styles.assignStylesValue(modConfig.modResults, {
            add: true,
            parent: AndroidConfig.Styles.getAppThemeGroup(),
            name: "android:autofilledHighlight",
            value: "@android:color/transparent",
        });

        return modConfig;
    });
}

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

    if (!isDevelopment) return withoutAutofillHighlight(base);

    return withoutAutofillHighlight({
        ...base,
        name: `${base.name} (Dev)`,
        // Its own scheme too, or Android would have two apps claiming the same
        // verification and password reset links.
        scheme: "cognis-dev",
        android: { ...config.android, package: "com.cognis.app.dev" },
    });
}
