import { authClient } from "@/lib/auth";
import { APP_SCHEME } from "@/lib/scheme";

export async function handleForgotPassword(email: string) {
    // Points back into the app via its own URL scheme rather than a web
    // route, since there isn't one — the @better-auth/expo plugin is what
    // makes this land back on our own reset-password screen with a token.
    const { error } = await authClient.requestPasswordReset({
        email,
        redirectTo: `${APP_SCHEME}://reset-password`,
    });

    if (error) {
        return { error: error.message || "Could not send the reset email" };
    }
    return {};
}
