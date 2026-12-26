import { betterAuth } from "better-auth/minimal";
import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { expo } from "@better-auth/expo";

import { db, schemas } from "@cognis/database";
import { sendResetPasswordEmail, sendVerificationEmail } from "./email/index.js";
import env from "../shared/config/env.js";
import { BROWSER_ORIGINS } from "../shared/config/origins.js";

export const auth = betterAuth({
    database: drizzleAdapter(db, { provider: "pg", schema: schemas }),
    plugins: [expo()],
    trustedOrigins: [
        ...BROWSER_ORIGINS,
        "cognis://",
        ...(env.NODE_ENV === "development"
            ? ["cognis-dev://", "exp://", "exp://**", "exp://192.168.*.*:*/**"]
            : []),
    ],
    emailAndPassword: {
        enabled: true,
        requireEmailVerification: true,
        sendResetPassword: async ({ user, url }) => {
            await sendResetPasswordEmail(user.email, url);
        },
    },
    emailVerification: {
        sendOnSignUp: true,
        autoSignInAfterVerification: true,
        sendVerificationEmail: async ({ user, url }) => {
            await sendVerificationEmail(user.email, url);
        },
    },
});
