import { authClient } from "@/lib/auth";
import { buildAppUrl } from "@/lib/scheme";

export async function handleForgotPassword(email: string) {
    // Better Auth appends the token to this, which is how it reaches our
    // reset-password screen.
    const { error } = await authClient.requestPasswordReset({
        email,
        redirectTo: buildAppUrl("reset-password"),
    });

    if (error) {
        return { error: error.message || "Could not send the reset email" };
    }
    return {};
}
